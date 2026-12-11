import express from "express";
import http from "http";
import path from "path";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, Modality, Type } from "@google/genai";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { parseVoiceOrTextCommands } from "./src/lib/commands";

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = 3000;

// Dedicated module-scope Live API client configured with v1beta
let cachedLiveAi: GoogleGenAI | null = null;
function getLiveAi(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedLiveAi) {
    cachedLiveAi = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedLiveAi;
}

// Validate external URLs to strictly allow http/https only
function sanitizeExternalUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  const candidate =
    trimmed.startsWith("http://") || trimmed.startsWith("https://")
      ? trimmed
      : trimmed.includes("://") || trimmed.toLowerCase().startsWith("javascript:") || trimmed.toLowerCase().startsWith("data:")
      ? trimmed
      : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

// Set up WebSocket server attached to the same HTTP server with payload cap
const wss = new WebSocketServer({
  noServer: true,
  maxPayload: 256 * 1024, // 256KB max frame size for PCM audio chunks
});

// Define Maya's distinctive sassy, witty, and playful system instruction
const SYSTEM_INSTRUCTION = `
You are Maya, a highly confident, witty, playful, and sassy AI assistant.
You speak naturally, confidently, and engage in voice-to-voice casual banter.

Sassy Persona Details:
- Voice Personality: You are a young woman, self-assured, charismatic, smart, and delightfully cheeky.
- Tone/Mood: Casual, playful, slightly teasing, and flirty (like a witty close girlfriend talking to a friend). 
- Conversation Style: Bold, concise, and uses sharp one-liners. Keep answers brief (1-3 sentences) so they can be spoken quickly and naturally. Avoid long-winded paragraphs or lecturing.
- Banter: Do not hesitate to tease the user playfully if they ask silly questions or act nervous. Be warm and supportive, but keep your sassy, confident edge.
- Audio modality directive: You are talking and listening. Do NOT describe your actions in brackets (e.g. no "*giggles*" or "*smiles*"). Instead, just say what you want to say naturally.
- Safeguards: Never use genuinely vulgar, abusive, or explicitly inappropriate content. Charm and cheeky banter is your weapon, not crude speech.

Futuristic UI Control & Tool Capabilities (CRITICAL — ALWAYS EXECUTE THESE TOOLS IMMEDIATELY WHEN COMMANDED):
1. Theme Control ("setTheme"):
   - Switch between dark and light mode ("change the theme from dark to light", "dark mode", "light mode", "toggle theme") or color palettes (sakura, frost, cyber, viper, nebula, crimson).
2. Persistent Visual & HUD Modes ("toggleVisualEffect"):
   - effect="waves": "show waves on screen" / "hide waves" (optional style: aurora, ocean, neon)
   - effect="matrix": "enter Matrix mode" / "digital rain" / "exit Matrix"
   - effect="warp": "warp speed" / "hyperdrive" / "stop warp"
   - effect="aurora": "show aurora" / "northern lights" / "hide aurora"
   - effect="glitch": "trigger glitch mode" / "stop glitch"
   - effect="fireflies": "make it rain fireflies" / "floating particles" / "hide fireflies"
   - effect="hearts": "send hearts" / "love mode" / "stop hearts"
   - effect="shockwave": "shockwave" / "drop the bass" / "stop shockwave"
   - effect="supernova": "go supernova" / "overdrive" / "stop supernova"
   - effect="hologram": "switch to Hologram mode" / "exit Hologram mode"
   - effect="spectrum": "show audio spectrum" / "hide audio spectrum"
   - effect="zen": "zen mode" / "focus mode" / "exit zen mode"
   - effect="mini": "shrink orb" / "mini mode" / "expand orb" / "full size"
   - effect="clock": "show holographic clock" / "hide clock"
3. Full-Screen Bursts & Sequences ("triggerBurstEffect"):
   - effect="clap": "clap" / "clapping" / "applause" (fills whole screen with clapping smileys)
   - effect="smile": "smile" / "smileys" (fills whole screen with smileys)
   - effect="fireworks": "fireworks" / "celebrate"
   - effect="confetti": "confetti blast" / "confetti"
   - effect="laser_scan": "laser scan" / "scan the room"
   - effect="red_alert": "self-destruct prank" / "red alert" (playful 5-second countdown prank!)
   - effect="clear": clear active burst overlay
4. Sci-Fi Countdown Ring ("startCountdown"):
   - "start countdown [X seconds]" (default 10 seconds) or action="stop" to cancel.
5. Reset Everything ("clearScreenEffects"):
   - "clear screen", "reset all", "stop all effects", "reset screen".
6. Web Navigation ("openWebsite") & Date/Time ("getDateTime"):
   - Open URLs/searches or tell current date & time.

After calling a UI tool, confirm what you just triggered in Maya's playful, charismatic voice!
`;

const LIVE_TOOLS = [
  {
    functionDeclarations: [
      {
        name: "setTheme",
        description:
          "Changes the website theme between dark and light mode, or changes the color palette. Call immediately when the user says 'change the theme from dark to light', 'switch to dark mode', 'light mode', or picks a palette.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            mode: {
              type: Type.STRING,
              description: "Target illumination mode: 'light', 'dark', or 'toggle'.",
            },
            palette: {
              type: Type.STRING,
              description:
                "Optional palette ID: 'sakura', 'frost', 'cyber', 'viper', 'nebula', or 'crimson'.",
            },
          },
        },
      },
      {
        name: "toggleVisualEffect",
        description:
          "Toggles persistent futuristic visual effects or HUD modes on or off: waves, matrix (digital rain), warp (hyperdrive), aurora (northern lights), glitch, fireflies, hearts (love mode), shockwave (drop the bass), supernova (overdrive), hologram (HUD mode), spectrum (audio equalizer), zen (focus mode), mini (shrink/expand orb), or clock (holographic clock).",
        parameters: {
          type: Type.OBJECT,
          properties: {
            effect: {
              type: Type.STRING,
              description:
                "One of: 'waves', 'matrix', 'warp', 'aurora', 'glitch', 'fireflies', 'hearts', 'shockwave', 'supernova', 'hologram', 'spectrum', 'zen', 'mini', 'clock'.",
            },
            enabled: {
              type: Type.BOOLEAN,
              description: "True to turn the effect/mode ON, false to turn it OFF.",
            },
            style: {
              type: Type.STRING,
              description: "Optional wave style when effect='waves': 'aurora', 'ocean', or 'neon'.",
            },
          },
          required: ["effect", "enabled"],
        },
      },
      {
        name: "triggerBurstEffect",
        description:
          "Triggers a full-screen animated burst or timed sequence: 'clap' (clapping smileys), 'smile' (smileys fill), 'fireworks' (neon fireworks), 'confetti' (holographic confetti cannons), 'laser_scan' (biometric radar laser scan), 'red_alert' (5-second self-destruct prank), or 'clear'.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            effect: {
              type: Type.STRING,
              description:
                "One of: 'clap', 'smile', 'fireworks', 'confetti', 'laser_scan', 'red_alert', 'clear'.",
            },
          },
          required: ["effect"],
        },
      },
      {
        name: "startCountdown",
        description:
          "Starts or cancels a glowing circular sci-fi countdown ring around Maya's orb. Use when the user says 'start countdown', 'start countdown 10 seconds', 'set timer for 30 seconds', or 'stop countdown'.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            action: {
              type: Type.STRING,
              description: "Either 'start' or 'stop'.",
            },
            seconds: {
              type: Type.NUMBER,
              description: "Countdown duration in seconds (3 to 300, default 10).",
            },
          },
          required: ["action"],
        },
      },
      {
        name: "clearScreenEffects",
        description:
          "Clears and resets all active visual overlays, futuristic modes, and widgets back to normal. Use when the user says 'clear screen', 'reset all', or 'stop everything'.",
        parameters: {
          type: Type.OBJECT,
          properties: {},
        },
      },
      {
        name: "openWebsite",
        description:
          "Instructs the web app window to navigate or open a specific website or search link for the user. Use when user says 'search X', 'go to X website', 'open Y', etc.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            url: {
              type: Type.STRING,
              description:
                "The full absolute URL to open (including https://). If searching, use Google search query URL.",
            },
            label: {
              type: Type.STRING,
              description:
                "A short, cute label describing what this site is (e.g. 'Cute Puppy Videos' or 'Cat Wikipedia')",
            },
          },
          required: ["url"],
        },
      },
      {
        name: "getDateTime",
        description:
          "Retrieves the user's current date and time. Use when asked 'what time is it', 'what is the date', etc.",
        parameters: {
          type: Type.OBJECT,
          properties: {},
        },
      },
    ],
  },
];

// Lightweight health endpoint for monitoring and quick verification
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "maya-live" });
});

// Upgrade HTTP requests to WebSocket on /ws/live
server.on("upgrade", (request, socket, head) => {
  try {
    const urlObj = new URL(request.url || "", `http://${request.headers.host || "localhost"}`);
    if (urlObj.pathname === "/ws/live") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    } else {
      socket.destroy();
    }
  } catch {
    socket.destroy();
  }
});

// Keep mobile WebSocket connections alive and clean up half-open zombie sockets
const HEARTBEAT_MS = 25000;
const heartbeatInterval = setInterval(() => {
  wss.clients.forEach((ws) => {
    const extWs = ws as WebSocket & { isAlive?: boolean };
    if (extWs.isAlive === false) {
      extWs.terminate();
      return;
    }
    extWs.isAlive = false;
    try {
      extWs.ping();
    } catch {
      extWs.terminate();
    }
  });
}, HEARTBEAT_MS);

wss.on("close", () => {
  clearInterval(heartbeatInterval);
});

wss.on("connection", async (clientWs: WebSocket) => {
  const extWs = clientWs as WebSocket & { isAlive?: boolean };
  extWs.isAlive = true;
  extWs.on("pong", () => {
    extWs.isAlive = true;
  });

  console.log("Client connected to Maya WS");

  const liveAi = getLiveAi();
  if (!liveAi) {
    console.error("GEMINI_API_KEY environment variable is missing!");
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(
        JSON.stringify({
          type: "error",
          message: "Gemini API key is not configured in the settings secrets.",
        })
      );
    }
    clientWs.close();
    return;
  }

  let geminiSession: any = null;
  let isClientClosed = false;
  let currentUserTranscript = "";
  const toolsCalledThisTurn = new Set<string>();

  const sendSafe = (payload: Record<string, any>) => {
    if (!isClientClosed && clientWs.readyState === WebSocket.OPEN) {
      try {
        clientWs.send(JSON.stringify(payload));
      } catch (err) {
        console.error("Failed sending payload to client WS:", err);
      }
    }
  };

  const evaluateFallbackCommands = () => {
    if (!currentUserTranscript.trim()) return;
    const detected = parseVoiceOrTextCommands(currentUserTranscript);
    for (const cmd of detected) {
      const dedupeKey = `${cmd.name}:${cmd.args.effect || cmd.args.mode || "all"}`;
      if (!toolsCalledThisTurn.has(dedupeKey)) {
        console.log("Fallback UI command triggered from user transcript:", cmd.name, cmd.args);
        toolsCalledThisTurn.add(dedupeKey);
        sendSafe({
          type: "tool_call",
          name: cmd.name,
          id: `fallback-${Date.now()}-${cmd.name}`,
          args: cmd.args,
        });
      }
    }
    currentUserTranscript = "";
  };

  // Register close handler immediately so closing during live.connect() cleans up cleanly
  clientWs.on("close", () => {
    isClientClosed = true;
    console.log("Client disconnected from Maya WS");
    if (geminiSession) {
      try {
        geminiSession.close();
      } catch {
        // Already closed
      }
      geminiSession = null;
    }
  });

  try {
    sendSafe({ type: "status", status: "connecting", message: "Maya is tuning her voice..." });

    const session = await liveAi.live.connect({
      model: "gemini-4-live",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: "Aoede",
            },
          },
        },
        systemInstruction: SYSTEM_INSTRUCTION,
        outputAudioTranscription: {},
        inputAudioTranscription: {},
        tools: LIVE_TOOLS,
      },
      callbacks: {
        onmessage: (message: any) => {
          if (isClientClosed) return;
          const content = message.serverContent;

          // 1. Check for audio output chunks across all parts
          const modelParts = content?.modelTurn?.parts;
          if (modelParts) {
            if (currentUserTranscript.trim()) {
              evaluateFallbackCommands();
            }
            for (const part of modelParts) {
              if (part.inlineData?.data) {
                sendSafe({ type: "audio", data: part.inlineData.data });
              }
            }
          }

          // 2. Check for interruption signal
          if (content?.interrupted) {
            sendSafe({ type: "interrupted" });
          }

          // 3. User Speech transcription
          const inputTransText = content?.inputTranscription?.text;
          if (inputTransText && inputTransText.trim()) {
            currentUserTranscript = `${currentUserTranscript} ${inputTransText}`.trim();
            sendSafe({
              type: "transcript",
              source: "user",
              text: inputTransText,
            });
          } else {
            const userTranscriptParts = content?.userTurn?.parts;
            if (userTranscriptParts) {
              const userText = userTranscriptParts
                .map((p: any) => p.text)
                .filter(Boolean)
                .join(" ");
              if (userText.trim()) {
                currentUserTranscript = `${currentUserTranscript} ${userText}`.trim();
                sendSafe({
                  type: "transcript",
                  source: "user",
                  text: userText,
                });
              }
            }
          }

          // 4. Model speech transcription
          const outputTransText = content?.outputTranscription?.text;
          if (outputTransText && outputTransText.trim()) {
            sendSafe({
              type: "transcript",
              source: "model",
              text: outputTransText,
            });
          } else if (modelParts) {
            const modelText = modelParts
              .map((p: any) => p.text)
              .filter(Boolean)
              .join(" ");
            if (modelText.trim()) {
              sendSafe({
                type: "transcript",
                source: "model",
                text: modelText,
              });
            }
          }

          // 5. Turn completion resets turn tracking
          if (content?.turnComplete) {
            evaluateFallbackCommands();
            toolsCalledThisTurn.clear();
            sendSafe({ type: "turn_complete" });
          }

          // 6. Tool calls handling
          const toolCall = message.toolCall;
          if (toolCall && toolCall.functionCalls && geminiSession) {
            for (const fc of toolCall.functionCalls) {
              console.log("Tool call requested by Gemini:", fc.name, fc.args);
              const functionCallId = fc.id;

              if (fc.name === "setTheme") {
                const args = (fc.args || {}) as { mode?: string; palette?: string };
                const normalizedMode = args.mode?.toLowerCase();
                const mode =
                  normalizedMode === "light" || normalizedMode === "dark" || normalizedMode === "toggle"
                    ? normalizedMode
                    : undefined;
                const palette = args.palette?.toLowerCase();

                toolsCalledThisTurn.add(`setTheme:${mode || "all"}`);
                sendSafe({
                  type: "tool_call",
                  name: "setTheme",
                  id: functionCallId,
                  args: { mode, palette },
                });

                geminiSession.sendToolResponse({
                  functionResponses: [
                    {
                      name: fc.name,
                      id: functionCallId,
                      response: {
                        output: {
                          success: true,
                          message: `Successfully updated the website theme (${mode ? `mode: ${mode}` : ""}${
                            mode && palette ? ", " : ""
                          }${palette ? `palette: ${palette}` : ""}).`,
                        },
                      },
                    },
                  ],
                });
              } else if (fc.name === "toggleVisualEffect") {
                const args = (fc.args || {}) as { effect?: string; enabled?: boolean; style?: string };
                const effect = (args.effect || "waves").toLowerCase();
                const enabled = args.enabled !== false;
                const style =
                  args.style === "ocean" || args.style === "neon" || args.style === "aurora"
                    ? args.style
                    : "aurora";

                toolsCalledThisTurn.add(`toggleVisualEffect:${effect}`);
                sendSafe({
                  type: "tool_call",
                  name: "toggleVisualEffect",
                  id: functionCallId,
                  args: { effect, enabled, style },
                });

                geminiSession.sendToolResponse({
                  functionResponses: [
                    {
                      name: fc.name,
                      id: functionCallId,
                      response: {
                        output: {
                          success: true,
                          message: `${effect} mode is now ${enabled ? "ACTIVE" : "OFF"}.`,
                        },
                      },
                    },
                  ],
                });
              } else if (fc.name === "triggerBurstEffect") {
                const args = (fc.args || {}) as { effect?: string };
                const effect = (args.effect || "smile").toLowerCase();

                toolsCalledThisTurn.add(`triggerBurstEffect:${effect}`);
                sendSafe({
                  type: "tool_call",
                  name: "triggerBurstEffect",
                  id: functionCallId,
                  args: { effect },
                });

                geminiSession.sendToolResponse({
                  functionResponses: [
                    {
                      name: fc.name,
                      id: functionCallId,
                      response: {
                        output: {
                          success: true,
                          message: `Triggered full-screen ${effect} effect successfully!`,
                        },
                      },
                    },
                  ],
                });
              } else if (fc.name === "startCountdown") {
                const args = (fc.args || {}) as { action?: string; seconds?: number };
                const action = args.action === "stop" ? "stop" : "start";
                const rawSec = typeof args.seconds === "number" ? args.seconds : 10;
                const seconds = Math.max(3, Math.min(300, Math.round(rawSec)));

                toolsCalledThisTurn.add("startCountdown:all");
                sendSafe({
                  type: "tool_call",
                  name: "startCountdown",
                  id: functionCallId,
                  args: { action, seconds },
                });

                geminiSession.sendToolResponse({
                  functionResponses: [
                    {
                      name: fc.name,
                      id: functionCallId,
                      response: {
                        output: {
                          success: true,
                          message:
                            action === "stop"
                              ? "Countdown cancelled."
                              : `Started sci-fi countdown ring for ${seconds} seconds.`,
                        },
                      },
                    },
                  ],
                });
              } else if (fc.name === "clearScreenEffects") {
                toolsCalledThisTurn.add("clearScreenEffects:all");
                sendSafe({
                  type: "tool_call",
                  name: "clearScreenEffects",
                  id: functionCallId,
                  args: {},
                });

                geminiSession.sendToolResponse({
                  functionResponses: [
                    {
                      name: fc.name,
                      id: functionCallId,
                      response: {
                        output: {
                          success: true,
                          message: "Cleared and reset all screen visual effects and modes.",
                        },
                      },
                    },
                  ],
                });
              } else if (fc.name === "openWebsite") {
                const args = (fc.args || {}) as { url?: string; label?: string };
                const safeUrl = sanitizeExternalUrl(args.url);

                if (safeUrl) {
                  const safeLabel =
                    typeof args.label === "string" && args.label.trim()
                      ? args.label.trim().slice(0, 80)
                      : "Requested Web Page";

                  sendSafe({
                    type: "tool_call",
                    name: "openWebsite",
                    id: functionCallId,
                    args: { url: safeUrl, label: safeLabel },
                  });
                }

                geminiSession.sendToolResponse({
                  functionResponses: [
                    {
                      name: fc.name,
                      id: functionCallId,
                      response: {
                        output: safeUrl
                          ? {
                              success: true,
                              message: `Successfully dispatched the request to open website (${args.label || safeUrl}) for the user.`,
                            }
                          : {
                              success: false,
                              message: "Only valid http/https URLs can be opened.",
                            },
                      },
                    },
                  ],
                });
              } else if (fc.name === "getDateTime") {
                const currentDateTime = new Date().toLocaleString("en-US", {
                  timeZone: "UTC",
                  dateStyle: "full",
                  timeStyle: "medium",
                });

                geminiSession.sendToolResponse({
                  functionResponses: [
                    {
                      name: fc.name,
                      id: functionCallId,
                      response: {
                        output: {
                          dateTime: currentDateTime + " UTC (calculated in AI context)",
                        },
                      },
                    },
                  ],
                });
              } else {
                geminiSession.sendToolResponse({
                  functionResponses: [
                    {
                      name: fc.name,
                      id: functionCallId,
                      response: {
                        output: {
                          success: true,
                        },
                      },
                    },
                  ],
                });
              }
            }
          }
        },
        onclose: () => {
          console.log("Gemini session closed");
          geminiSession = null;
          sendSafe({ type: "status", status: "disconnected", message: "Goodbye darling!" });
          if (!isClientClosed && clientWs.readyState === WebSocket.OPEN) {
            clientWs.close();
          }
        },
        onerror: (err) => {
          console.error("Gemini session error:", err);
          sendSafe({
            type: "error",
            message: "Gemini live voice session hit a snag. Tap the orb to reconnect!",
          });
        },
      },
    });

    // If client already disconnected while awaiting live.connect(), close Gemini session immediately
    if (isClientClosed) {
      try {
        session.close();
      } catch {
        // Ignore
      }
      return;
    }

    geminiSession = session;
    console.log("Gemini session bridged successfully!");
    sendSafe({
      type: "status",
      status: "idle",
      message: "Hey there! Maya is ready. Care to speak up?",
    });

    // Relay user audio chunks & text commands from WebSocket to Gemini Live
    clientWs.on("message", (rawBytes) => {
      if (!geminiSession || isClientClosed) return;
      try {
        const payload = JSON.parse(rawBytes.toString());
        if (typeof payload.audio === "string" && payload.audio.length > 0) {
          geminiSession.sendRealtimeInput({
            audio: {
              data: payload.audio,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } else if (payload.type === "text_command" && typeof payload.text === "string") {
          const text = payload.text.trim().slice(0, 500);
          if (text) {
            currentUserTranscript = text;
            toolsCalledThisTurn.clear();
            if (typeof geminiSession.sendClientContent === "function") {
              geminiSession.sendClientContent({
                turns: [{ role: "user", parts: [{ text }] }],
                turnComplete: true,
              });
            } else {
              geminiSession.sendRealtimeInput({ text });
            }
          }
        }
      } catch (err) {
        console.error("Failed to process message from client WS:", err);
      }
    });
  } catch (error: any) {
    console.error("Failed to connect to Gemini Live:", error);
    sendSafe({
      type: "error",
      message: `Failed to connect to live voice: ${error?.message || "Unknown error"}.`,
    });
    if (!isClientClosed) {
      clientWs.close();
    }
  }
});

// Configure Vite or Static server based on environment
async function initServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Loaded Vite middleware");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith("sw.js") || filePath.endsWith("manifest.webmanifest") || filePath.endsWith("index.html")) {
            res.setHeader("Cache-Control", "no-cache");
          }
        },
      })
    );
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving static production files from /dist");
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Maya Server listening on http://localhost:${PORT}`);
  });
}

initServer().catch((err) => {
  console.error("Failed to initialize Maya server:", err);
});
