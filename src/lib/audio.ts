/**
 * Utility functions for capturing and playing PCM audio via Web Audio API.
 * Optimized for Gemini Live API audio-to-audio streaming.
 */

// Downsample Float32 client audio to 16000Hz
export function downsampleBuffer(
  buffer: Float32Array,
  inputSampleRate: number,
  outputSampleRate = 16000
): Float32Array {
  if (inputSampleRate === outputSampleRate) {
    return buffer;
  }
  const sampleRateRatio = inputSampleRate / outputSampleRate;
  const newLength = Math.round(buffer.length / sampleRateRatio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * sampleRateRatio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
      accum += buffer[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

// Convert Float32 data to PCM 16-bit signed integer buffer
export function float32ToInt16(float32Array: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(float32Array.length * 2);
  const view = new DataView(buffer);
  let offset = 0;
  for (let i = 0; i < float32Array.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buffer;
}

// Convert ArrayBuffer to Base64 String using chunked encoding (avoids O(n^2) string churn)
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x2000; // 8KB chunks safe for Function.prototype.apply
  const chunks: string[] = [];
  for (let i = 0; i < bytes.byteLength; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.byteLength));
    chunks.push(String.fromCharCode.apply(null, slice as unknown as number[]));
  }
  return btoa(chunks.join(""));
}

// Convert Base64 PCM 16-bit data back to Float32Array
export function base64ToFloat32(base64: string): Float32Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const sampleCount = Math.floor(bytes.byteLength / 2);
  const int16View = new Int16Array(bytes.buffer, bytes.byteOffset, sampleCount);
  const float32Array = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32Array[i] = int16View[i] / (int16View[i] < 0 ? 0x8000 : 0x7fff);
  }
  return float32Array;
}

const VOLUME_THROTTLE_MS = 55;

export class AudioStreamer {
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private silentGainNode: GainNode | null = null;
  private activePlaybacks: AudioBufferSourceNode[] = [];
  private nextStartTime = 0;
  private isMuted = false;

  // Throttle state to keep React UI responsive (~18Hz max meter updates)
  private lastMicEmitAt = 0;
  private lastMicLevel = -1;
  private lastOutEmitAt = 0;
  private lastOutLevel = -1;

  // Callbacks for live volume meters in the UI
  public onMicVolume: ((vol: number) => void) | null = null;
  public onOutputVolume: ((vol: number) => void) | null = null;

  constructor() {}

  private getOrCreateAudioContext(): AudioContext {
    if (!this.audioContext || this.audioContext.state === "closed") {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        throw new Error("Web Audio API is not supported in this browser.");
      }
      this.audioContext = new AudioCtx();
    }
    return this.audioContext;
  }

  private emitMicVolume(level: number, force = false) {
    if (!this.onMicVolume) return;
    const now = performance.now();
    const boundaryChange = (level === 0) !== (this.lastMicLevel === 0);
    if (!force && !boundaryChange) {
      if (now - this.lastMicEmitAt < VOLUME_THROTTLE_MS) return;
      if (Math.abs(level - this.lastMicLevel) < 2) return;
    }
    this.lastMicEmitAt = now;
    this.lastMicLevel = level;
    this.onMicVolume(level);
  }

  private emitOutputVolume(level: number, force = false) {
    if (!this.onOutputVolume) return;
    const now = performance.now();
    const boundaryChange = (level === 0) !== (this.lastOutLevel === 0);
    if (!force && !boundaryChange) {
      if (now - this.lastOutEmitAt < VOLUME_THROTTLE_MS) return;
      if (Math.abs(level - this.lastOutLevel) < 2) return;
    }
    this.lastOutEmitAt = now;
    this.lastOutLevel = level;
    this.onOutputVolume(level);
  }

  /**
   * Mute or unmute microphone audio capture.
   * When muted, hardware mic tracks are disabled and audio chunks are suppressed
   * so ambient noise is completely filtered out, while assistant output playback
   * remains crystal-clear and uninterrupted.
   */
  setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.mediaStream) {
      this.mediaStream.getAudioTracks().forEach((track) => {
        track.enabled = !muted;
      });
    }
    if (muted) {
      this.emitMicVolume(0, true);
    }
  }

  getIsMuted(): boolean {
    return this.isMuted;
  }

  /**
   * Call synchronously inside a user tap/click handler so iOS Safari and
   * mobile Chrome unlock the AudioContext before async WebSocket setup finishes.
   */
  async prepareAudio() {
    const ctx = this.getOrCreateAudioContext();
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // Will retry on next audio event
      }
    }
  }

  async startRecording(onChunk: (base64: string) => void) {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      throw new Error(
        "Microphone capture requires a secure HTTPS connection and a browser with microphone support."
      );
    }

    const ctx = this.getOrCreateAudioContext();

    // Resume context if suspended (browser security blocks audio start)
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    // Stop any leftover recording nodes before attaching a new stream
    this.stopRecording();

    this.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    // Respect existing mute state upon media stream creation
    if (this.isMuted) {
      this.mediaStream.getAudioTracks().forEach((track) => {
        track.enabled = false;
      });
    }

    const inputSampleRate = ctx.sampleRate;
    this.sourceNode = ctx.createMediaStreamSource(this.mediaStream);

    // Capture audio using 4096-sample buffer for smooth low-overhead streaming
    this.processorNode = ctx.createScriptProcessor(4096, 1, 1);

    this.processorNode.onaudioprocess = (e) => {
      // If mic is muted, zero out mic volume visualization and send no audio to server
      if (this.isMuted) {
        this.emitMicVolume(0);
        return;
      }

      const float32Channel = e.inputBuffer.getChannelData(0);

      // Calculate real-time speaker amplitude (RMS) for UI visualization
      let sum = 0;
      for (let i = 0; i < float32Channel.length; i++) {
        sum += float32Channel[i] * float32Channel[i];
      }
      const rms = Math.sqrt(sum / float32Channel.length);
      const level = Math.round(Math.min(100, rms * 400));
      this.emitMicVolume(level);

      // Process and downsample to 16kHz PCM16
      const downsampled = downsampleBuffer(float32Channel, inputSampleRate, 16000);
      const int16Buffer = float32ToInt16(downsampled);
      const base64 = arrayBufferToBase64(int16Buffer);

      onChunk(base64);
    };

    // Route through a zero-gain node so mic input does not loop back through mobile speakers
    this.silentGainNode = ctx.createGain();
    this.silentGainNode.gain.value = 0;

    this.sourceNode.connect(this.processorNode);
    this.processorNode.connect(this.silentGainNode);
    this.silentGainNode.connect(ctx.destination);
  }

  stopRecording() {
    if (this.processorNode) {
      this.processorNode.disconnect();
      this.processorNode.onaudioprocess = null;
      this.processorNode = null;
    }
    if (this.silentGainNode) {
      this.silentGainNode.disconnect();
      this.silentGainNode = null;
    }
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
    this.emitMicVolume(0, true);
  }

  playChunk(base64Audio: string) {
    if (!base64Audio) return;

    const ctx = this.getOrCreateAudioContext();

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    let float32Data: Float32Array;
    try {
      float32Data = base64ToFloat32(base64Audio);
    } catch {
      return;
    }

    if (float32Data.length === 0) return;

    // Gemini Live sends 24kHz PCM audio chunks
    const buffer = ctx.createBuffer(1, float32Data.length, 24000);
    buffer.getChannelData(0).set(float32Data);

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    // Analyze volume of output speech to animate AI avatar waves
    let sum = 0;
    for (let i = 0; i < float32Data.length; i++) {
      sum += float32Data[i] * float32Data[i];
    }
    const rms = Math.sqrt(sum / float32Data.length);
    const playbackVol = Math.round(Math.min(100, rms * 400));
    this.emitOutputVolume(playbackVol);

    source.connect(ctx.destination);

    const currentTime = ctx.currentTime;
    // Buffer nextStartTime to avoid gaps from network latency/jitter, and cap excessive drift
    if (this.nextStartTime < currentTime || this.nextStartTime > currentTime + 3.0) {
      this.nextStartTime = currentTime + 0.05;
    }

    source.start(this.nextStartTime);
    this.nextStartTime += buffer.duration;

    this.activePlaybacks.push(source);
    source.onended = () => {
      this.activePlaybacks = this.activePlaybacks.filter((s) => s !== source);
      if (this.activePlaybacks.length === 0) {
        this.emitOutputVolume(0, true);
      }
    };
  }

  // Instantly halt all playbacks (essential for interruption mechanics)
  stopAllPlayback() {
    this.activePlaybacks.forEach((node) => {
      try {
        node.onended = null;
        node.stop();
        node.disconnect();
      } catch {
        // Already ended or inactive
      }
    });
    this.activePlaybacks = [];
    this.nextStartTime = 0;
    this.emitOutputVolume(0, true);
  }

  close() {
    this.stopRecording();
    this.stopAllPlayback();
    if (this.audioContext) {
      const ctx = this.audioContext;
      this.audioContext = null;
      if (ctx.state !== "closed") {
        ctx.close().catch(() => {});
      }
    }
  }
}
