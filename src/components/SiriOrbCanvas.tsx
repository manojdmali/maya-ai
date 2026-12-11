import React, { useEffect, useRef } from "react";
import { AppState } from "../types";

export type CanvasOrbMode = "siri-fluid" | "kinetic-mesh";

interface SiriOrbCanvasProps {
  mode: CanvasOrbMode;
  status: AppState;
  micVolume: number; // 0 - 100
  outputVolume: number; // 0 - 100
  accentHex: string;
  colorMode: "dark" | "light";
  size?: number; // default 380
  onClick?: () => void;
  className?: string;
}

// Hex helper to convert hex to RGB 0.0 - 1.0
function hexToRgbNorm(hex: string): [number, number, number] {
  let clean = hex.replace("#", "");
  if (clean.length === 3) {
    clean = clean.split("").map((c) => c + c).join("");
  }
  const num = parseInt(clean, 16);
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ];
}

// Fullscreen Quad Vertex Shader
const VERTEX_SHADER_SRC = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

// Option 1: Photorealistic Apple Siri Volumetric Fluid Aurora GLSL Fragment Shader
const SIRI_FLUID_FRAGMENT_SHADER_SRC = `
  precision highp float;
  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_energy;
  uniform float u_status; // 0: disconnected, 1: connecting, 2: idle, 3: listening, 4: speaking, 5: error
  uniform vec3 u_accent;
  uniform float u_dark_mode; // 1.0 = dark, 0.0 = light

  varying vec2 v_uv;

  // 3D Simplex Noise implementation (Ian McEwan, Ashima Arts)
  vec4 permute(vec4 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
  vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v){
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);

    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);

    vec3 x1 = x0 - i1 + 1.0 * C.xxx;
    vec3 x2 = x0 - i2 + 2.0 * C.xxx;
    vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;

    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
               i.z + vec4(0.0, i1.z, i2.z, 1.0))
             + i.y + vec4(0.0, i1.y, i2.y, 1.0))
             + i.x + vec4(0.0, i1.x, i2.x, 1.0));

    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;

    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);

    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);

    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);

    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);

    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;

    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  // Fractional Brownian Motion for silky fluid displacement
  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.52;
    vec3 shift = vec3(12.34);
    for (int i = 0; i < 4; ++i) {
      v += a * snoise(p);
      p = p * 2.08 + shift;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // Normalized centered coordinates [-1, 1]
    vec2 st = (gl_FragCoord.xy / u_resolution - 0.5) * 2.0;
    // Aspect ratio correction for pixel-perfect sphere
    st.x *= u_resolution.x / u_resolution.y;

    float r = length(st);
    float R = 0.74; // Sphere radius

    // Velocity driven by voice activity
    float speed = 0.45 + u_energy * 0.95;
    if (u_status < 0.5) speed = 0.16; // Gentle breathing when disconnected
    float t = u_time * speed;

    // Signature Apple Siri Chromatic Palette
    vec3 colCyan    = vec3(0.00, 0.88, 1.00); // Electric Cyan #00E0FF
    vec3 colMagenta = vec3(1.00, 0.12, 0.65); // Hot Siri Magenta #FF1FA6
    vec3 colPurple  = vec3(0.55, 0.18, 0.98); // Deep Royal Violet #8C2EFA
    vec3 colAmber   = vec3(1.00, 0.74, 0.20); // Warm Amber Highlight #FFBD33
    vec3 colWhite   = vec3(1.00, 1.00, 1.00); // Core Optical Hotspot

    // Seamlessly blend theme wardrobe accent into fluid ribbons
    vec3 customCyan = mix(colCyan, u_accent, 0.35);
    vec3 customMagenta = mix(colMagenta, u_accent * 1.15, 0.28);
    vec3 customPurple = mix(colPurple, u_accent * 0.9, 0.25);

    // If disconnected, dim down into sleek sleep nebula
    if (u_status < 0.5) {
      customCyan *= 0.35;
      customMagenta *= 0.30;
      customPurple *= 0.40;
      colAmber *= 0.18;
    }

    // Outer Atmospheric Halo & Glow (for r >= R and rim bleed)
    float distToEdge = r - R;
    float haloDecay = exp(-max(0.0, distToEdge) * 9.5);
    float haloEnergy = (0.32 + u_energy * 0.55);
    if (u_status < 0.5) haloEnergy *= 0.35;
    
    // Rotating chromatic rim aura
    float angle = atan(st.y, st.x);
    vec3 haloTint = mix(customCyan, customMagenta, 0.5 + 0.5 * sin(angle * 1.5 + t * 0.7));
    haloTint = mix(haloTint, customPurple, 0.35);
    vec3 outerHalo = haloTint * (haloDecay * haloEnergy);

    // Inside the 3D Sphere Surface
    if (r <= R) {
      // 3D Sphere Normal Vector
      float z = sqrt(max(0.0, R * R - r * r)) / R;
      vec3 N = vec3(st / R, z);
      vec3 V = vec3(0.0, 0.0, 1.0); // View direction

      // Fresnel Rim Glow: signature Apple glass luminescence
      float fresnel = pow(1.0 - N.z, 2.6);

      // Multi-layer 3D Fluid Domain Warping
      vec3 p = vec3(st * 1.45, z * 0.85);

      // Primary Flow Wave Vectors
      vec3 q = vec3(
        fbm(p + vec3(0.0, -t * 0.5, t * 0.35)),
        fbm(p + vec3(4.3, 1.2, -t * 0.45)),
        fbm(p + vec3(-2.1, -t * 0.35, 3.1))
      );

      // Turbulent Vortex Filaments
      vec3 w = vec3(
        fbm(p + 2.4 * q + vec3(1.7, 9.2, 0.4) + vec3(t * 0.25, -t * 0.15, 0.0)),
        fbm(p + 2.4 * q + vec3(8.3, 2.8, 1.2) + vec3(-t * 0.2, t * 0.3, 0.0)),
        fbm(p + 2.4 * q + vec3(3.1, 4.5, 6.7))
      );

      // 4 Multi-Chromatic Siri Fluid Layers
      // 1. Cyan/Aqua swirl
      float ribbon1 = fbm(p * 2.1 + w * 2.0 + vec3(t * 0.4, -t * 0.3, 0.0));
      ribbon1 = smoothstep(-0.15, 0.85, ribbon1);

      // 2. Magenta/Pink counter-swirl
      float ribbon2 = fbm(p * 2.3 - w * 1.9 + vec3(-t * 0.35, t * 0.45, 1.1));
      ribbon2 = smoothstep(-0.1, 0.88, ribbon2);

      // 3. Deep Violet mid-layer
      float ribbon3 = fbm(p * 1.75 + vec3(w.y, w.z, w.x) + vec3(t * 0.2));
      ribbon3 = smoothstep(-0.2, 0.78, ribbon3);

      // 4. Amber wave crests along high shear zones
      float amberCrests = pow(clamp(ribbon1 * ribbon2 * 2.4, 0.0, 1.0), 2.2);

      // 5. White Hot Optical Center
      float coreRadius = R * (0.55 + u_energy * 0.38);
      float coreGlow = pow(clamp(1.0 - r / coreRadius, 0.0, 1.0), 2.6) * (0.65 + u_energy * 0.85);
      if (u_status < 0.5) coreGlow *= 0.25;

      // Deep Cosmic Background inside the orb
      vec3 internalCol = u_dark_mode > 0.5 
        ? vec3(0.012, 0.008, 0.035) 
        : vec3(0.92, 0.90, 0.96);

      // Composite Fluid Plasma with Additive Chromatic Depth
      internalCol += customCyan * ribbon1 * 1.45;
      internalCol += customMagenta * ribbon2 * 1.55;
      internalCol += customPurple * ribbon3 * 1.2;
      internalCol += colAmber * amberCrests * 1.35;
      internalCol += colWhite * coreGlow * 1.25;

      // Fresnel rim glow tinted by chromatic aurora
      vec3 fresnelTint = mix(customCyan, customMagenta, 0.5 + 0.5 * sin(t + angle));
      internalCol += fresnelTint * (fresnel * 1.45);

      // Apple Specular Glass Reflection (Caustic Gloss)
      vec3 lightDir = normalize(vec3(-0.38, 0.58, 0.72));
      vec3 halfVec = normalize(lightDir + V);
      float specHighlight = pow(max(0.0, dot(N, halfVec)), 32.0) * 0.85;

      // Top-left crescent reflection (Apple Siri signature glass shine)
      vec2 crescentPos = st - vec2(-0.22 * R, 0.28 * R);
      float crescent = smoothstep(R * 0.75, R * 0.15, length(crescentPos)) * pow(N.z, 0.9) * 0.26;

      internalCol += vec3(1.0) * (specHighlight + crescent);

      // Delicate Glass Perimeter Contour
      float glassEdge = smoothstep(0.94, 0.995, r / R) * 0.55;
      internalCol += mix(vec3(1.0), fresnelTint, 0.6) * glassEdge;

      // Anti-aliased subpixel blending at the sphere boundary
      float sphereAlpha = 1.0 - smoothstep(R - 0.012, R + 0.004, r);
      vec3 blended = mix(outerHalo, internalCol, sphereAlpha);

      gl_FragColor = vec4(blended, clamp(sphereAlpha + haloDecay * haloEnergy, 0.0, 1.0));
    } else {
      // Outside the sphere: pure luminous atmospheric aura
      gl_FragColor = vec4(outerHalo, clamp(haloDecay * haloEnergy, 0.0, 1.0));
    }
  }
`;

// Option 2: Pro Quantum Harmonic Kinetic Sphere GLSL Fragment Shader
const KINETIC_MESH_FRAGMENT_SHADER_SRC = `
  precision highp float;
  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_energy;
  uniform float u_status;
  uniform vec3 u_accent;
  uniform float u_dark_mode;

  varying vec2 v_uv;

  void main() {
    vec2 st = (gl_FragCoord.xy / u_resolution - 0.5) * 2.0;
    st.x *= u_resolution.x / u_resolution.y;

    float r = length(st);
    float R = 0.74;

    float speed = 0.6 + u_energy * 1.2;
    if (u_status < 0.5) speed = 0.2;
    float t = u_time * speed;

    // Atmospheric halo for kinetic sphere
    float distToEdge = r - R;
    float halo = exp(-max(0.0, distToEdge) * 9.0) * (0.28 + u_energy * 0.45);
    if (u_status < 0.5) halo *= 0.3;
    vec3 haloCol = mix(u_accent, vec3(0.0, 0.85, 1.0), 0.5 + 0.5 * sin(t * 0.8));

    if (r <= R) {
      float z = sqrt(max(0.0, R * R - r * r)) / R;
      vec3 N = vec3(st / R, z);
      float angle = atan(N.x, N.z);
      float lat = asin(clamp(N.y, -1.0, 1.0));

      // 3D Harmonic Wave Resonances
      float wave1 = sin(lat * 14.0 + t * 3.0 + u_energy * 6.0) * cos(angle * 7.0 - t * 2.0);
      float wave2 = cos(lat * 8.0 - t * 2.5) * sin(angle * 12.0 + t * 4.0);
      float compositeWave = wave1 * 0.6 + wave2 * 0.4;

      // Resonant Latitude Rings
      float ringIntensity = pow(abs(cos(lat * 18.0 + compositeWave * (1.2 + u_energy * 2.0))), 8.0);
      float longIntensity = pow(abs(sin(angle * 14.0 + t + compositeWave)), 6.0);
      float grid = max(ringIntensity, longIntensity * 0.7);

      // Thin-film iridescent chromatic shift
      vec3 irid = 0.5 + 0.5 * cos(vec3(0.0, 0.33, 0.67) * 6.28318 + N.z * 3.5 + t * 0.5);
      vec3 meshCol = mix(u_accent, irid, 0.55);

      // Core Background
      vec3 baseSphere = u_dark_mode > 0.5 ? vec3(0.015, 0.018, 0.03) : vec3(0.94, 0.95, 0.98);

      // Fresnel & Glass Edge
      float fresnel = pow(1.0 - N.z, 2.5);
      vec3 outCol = baseSphere;
      outCol += meshCol * (grid * (0.8 + u_energy * 1.5));
      outCol += u_accent * (fresnel * 1.3);

      // Specular highlight
      vec3 lightDir = normalize(vec3(-0.35, 0.6, 0.75));
      vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));
      float spec = pow(max(0.0, dot(N, halfVec)), 32.0) * 0.75;
      outCol += vec3(1.0) * spec;

      // Subpixel AA
      float sphereAlpha = 1.0 - smoothstep(R - 0.012, R + 0.004, r);
      vec3 finalCol = mix(haloCol * halo, outCol, sphereAlpha);

      gl_FragColor = vec4(finalCol, clamp(sphereAlpha + halo, 0.0, 1.0));
    } else {
      gl_FragColor = vec4(haloCol * halo, clamp(halo, 0.0, 1.0));
    }
  }
`;

function createShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("Shader compilation error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(
  gl: WebGLRenderingContext,
  vertSrc: string,
  fragSrc: string
): WebGLProgram | null {
  const vs = createShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = createShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);

  // Shaders can be safely detached & deleted immediately after linking
  gl.detachShader(program, vs);
  gl.detachShader(program, fs);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("Program link error:", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

const SiriOrbCanvasInner: React.FC<SiriOrbCanvasProps> = ({
  mode,
  status,
  micVolume,
  outputVolume,
  accentHex,
  colorMode,
  size = 380,
  onClick,
  className = "",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Store fast-changing props in refs so WebGL program is NEVER torn down on volume ticks
  const livePropsRef = useRef({
    status,
    micVolume,
    outputVolume,
    accentRgb: hexToRgbNorm(accentHex),
    colorMode,
    size,
  });

  useEffect(() => {
    livePropsRef.current.status = status;
    livePropsRef.current.micVolume = micVolume;
    livePropsRef.current.outputVolume = outputVolume;
    livePropsRef.current.accentRgb = hexToRgbNorm(accentHex);
    livePropsRef.current.colorMode = colorMode;
    livePropsRef.current.size = size;
  }, [status, micVolume, outputVolume, accentHex, colorMode, size]);

  // Smooth interpolated values for natural voice inertia
  const stateRef = useRef({
    time: 0,
    smoothedEnergy: 0,
    lastFrameMs: 0,
  });

  // Resize canvas backing buffer only when `size` changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const isMobile = window.innerWidth < 640;
    // Cap DPR at 1.5 on phones so FBM fragment shader stays locked at 60fps without overheating
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    const nextW = Math.max(1, Math.round(size * dpr));
    const nextH = Math.max(1, Math.round(size * dpr));
    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW;
      canvas.height = nextH;
    }
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
  }, [size]);

  // Initialize WebGL (or 2D fallback) ONCE per canvas `mode` change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const isMobile = window.innerWidth < 640;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    const initSize = livePropsRef.current.size;
    canvas.width = Math.max(1, Math.round(initSize * dpr));
    canvas.height = Math.max(1, Math.round(initSize * dpr));
    canvas.style.width = `${initSize}px`;
    canvas.style.height = `${initSize}px`;

    const gl = (canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "default",
    }) ||
      canvas.getContext("webgl", {
        alpha: true,
        antialias: true,
        powerPreference: "default",
      })) as WebGLRenderingContext | null;

    let isRunning = true;
    let isContextLost = false;
    stateRef.current.lastFrameMs = performance.now();

    if (gl) {
      const fragSrc =
        mode === "siri-fluid"
          ? SIRI_FLUID_FRAGMENT_SHADER_SRC
          : KINETIC_MESH_FRAGMENT_SHADER_SRC;

      let program = createProgram(gl, VERTEX_SHADER_SRC, fragSrc);
      if (!program) return;

      let positionBuffer = gl.createBuffer();
      const bindPipeline = (prog: WebGLProgram, buf: WebGLBuffer | null) => {
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        const positions = new Float32Array([
          -1.0, -1.0,
           1.0, -1.0,
          -1.0,  1.0,
          -1.0,  1.0,
           1.0, -1.0,
           1.0,  1.0,
        ]);
        gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
        const aPositionLoc = gl.getAttribLocation(prog, "a_position");
        gl.enableVertexAttribArray(aPositionLoc);
        gl.vertexAttribPointer(aPositionLoc, 2, gl.FLOAT, false, 0, 0);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      };

      bindPipeline(program, positionBuffer);

      let uResLoc = gl.getUniformLocation(program, "u_resolution");
      let uTimeLoc = gl.getUniformLocation(program, "u_time");
      let uEnergyLoc = gl.getUniformLocation(program, "u_energy");
      let uStatusLoc = gl.getUniformLocation(program, "u_status");
      let uAccentLoc = gl.getUniformLocation(program, "u_accent");
      let uDarkModeLoc = gl.getUniformLocation(program, "u_dark_mode");

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        isContextLost = true;
      };
      const handleContextRestored = () => {
        isContextLost = false;
        program = createProgram(gl, VERTEX_SHADER_SRC, fragSrc);
        if (!program) return;
        positionBuffer = gl.createBuffer();
        bindPipeline(program, positionBuffer);
        uResLoc = gl.getUniformLocation(program, "u_resolution");
        uTimeLoc = gl.getUniformLocation(program, "u_time");
        uEnergyLoc = gl.getUniformLocation(program, "u_energy");
        uStatusLoc = gl.getUniformLocation(program, "u_status");
        uAccentLoc = gl.getUniformLocation(program, "u_accent");
        uDarkModeLoc = gl.getUniformLocation(program, "u_dark_mode");
      };

      canvas.addEventListener("webglcontextlost", handleContextLost);
      canvas.addEventListener("webglcontextrestored", handleContextRestored);

      const render = (now: number) => {
        if (!isRunning) return;
        animFrameRef.current = requestAnimationFrame(render);

        if (document.hidden || isContextLost || !program) {
          stateRef.current.lastFrameMs = now;
          return;
        }

        const d = stateRef.current;
        const dt = Math.min(0.05, Math.max(0.001, (now - d.lastFrameMs) / 1000));
        d.lastFrameMs = now;
        d.time += dt;

        const lp = livePropsRef.current;
        let targetEnergy = 0.05;
        if (lp.status === "connecting") targetEnergy = 0.35;
        else if (lp.status === "speaking") targetEnergy = 0.35 + (lp.outputVolume / 100) * 0.95;
        else if (lp.status === "listening") targetEnergy = 0.25 + (lp.micVolume / 100) * 0.85;
        else if (lp.status === "idle") targetEnergy = 0.12;
        else if (lp.status === "disconnected") targetEnergy = 0.02;

        // Frame-rate independent exponential smoothing
        const smoothFactor = 1 - Math.exp(-8.5 * dt);
        d.smoothedEnergy += (targetEnergy - d.smoothedEnergy) * smoothFactor;

        let statusCode = 0;
        if (lp.status === "connecting") statusCode = 1;
        else if (lp.status === "idle") statusCode = 2;
        else if (lp.status === "listening") statusCode = 3;
        else if (lp.status === "speaking") statusCode = 4;
        else if (lp.status === "error") statusCode = 5;

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        if (uResLoc) gl.uniform2f(uResLoc, canvas.width, canvas.height);
        if (uTimeLoc) gl.uniform1f(uTimeLoc, d.time);
        if (uEnergyLoc) gl.uniform1f(uEnergyLoc, d.smoothedEnergy);
        if (uStatusLoc) gl.uniform1f(uStatusLoc, statusCode);
        if (uAccentLoc) {
          gl.uniform3f(uAccentLoc, lp.accentRgb[0], lp.accentRgb[1], lp.accentRgb[2]);
        }
        if (uDarkModeLoc) gl.uniform1f(uDarkModeLoc, lp.colorMode === "dark" ? 1.0 : 0.0);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };

      animFrameRef.current = requestAnimationFrame(render);

      return () => {
        isRunning = false;
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        canvas.removeEventListener("webglcontextlost", handleContextLost);
        canvas.removeEventListener("webglcontextrestored", handleContextRestored);
        if (positionBuffer) gl.deleteBuffer(positionBuffer);
        if (program) gl.deleteProgram(program);
      };
    } else {
      // High-Fidelity 2D Canvas Fallback Renderer (if WebGL is unavailable)
      const ctx = canvas.getContext("2d", { alpha: true });
      if (!ctx) return;

      const render2DFallback = (now: number) => {
        if (!isRunning) return;
        animFrameRef.current = requestAnimationFrame(render2DFallback);
        if (document.hidden) {
          stateRef.current.lastFrameMs = now;
          return;
        }

        const d = stateRef.current;
        const dt = Math.min(0.05, Math.max(0.001, (now - d.lastFrameMs) / 1000));
        d.lastFrameMs = now;
        d.time += dt;

        const lp = livePropsRef.current;
        const r255 = Math.round(lp.accentRgb[0] * 255);
        const g255 = Math.round(lp.accentRgb[1] * 255);
        const b255 = Math.round(lp.accentRgb[2] * 255);

        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        const baseR = Math.min(canvas.width, canvas.height) * 0.36;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const haloGrad = ctx.createRadialGradient(cx, cy, baseR * 0.3, cx, cy, baseR * 1.35);
        haloGrad.addColorStop(0, `rgba(${r255}, ${g255}, ${b255}, 0.35)`);
        haloGrad.addColorStop(0.5, "rgba(236, 72, 153, 0.25)");
        haloGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 1.35, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
        ctx.clip();

        const coreGrad = ctx.createRadialGradient(cx - baseR * 0.25, cy - baseR * 0.25, baseR * 0.1, cx, cy, baseR * 1.05);
        if (lp.colorMode === "dark") {
          coreGrad.addColorStop(0, "rgba(35, 12, 42, 0.95)");
          coreGrad.addColorStop(0.7, "rgba(10, 6, 20, 0.98)");
          coreGrad.addColorStop(1, "rgba(2, 1, 6, 1)");
        } else {
          coreGrad.addColorStop(0, "rgba(255, 245, 252, 0.98)");
          coreGrad.addColorStop(1, "rgba(225, 220, 240, 0.95)");
        }
        ctx.fillStyle = coreGrad;
        ctx.fill();

        ctx.globalCompositeOperation = lp.colorMode === "dark" ? "screen" : "source-over";
        const pulseR = baseR * (0.82 + Math.sin(d.time * 2.5) * 0.05);
        const ribbonGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, pulseR);
        ribbonGlow.addColorStop(0, "rgba(255, 255, 255, 0.9)");
        ribbonGlow.addColorStop(0.3, "rgba(0, 225, 255, 0.75)");
        ribbonGlow.addColorStop(0.65, "rgba(255, 31, 140, 0.65)");
        ribbonGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = ribbonGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${r255}, ${g255}, ${b255}, 0.45)`;
        ctx.lineWidth = Math.max(2, canvas.width / 160);
        ctx.stroke();
        ctx.restore();
      };

      animFrameRef.current = requestAnimationFrame(render2DFallback);

      return () => {
        isRunning = false;
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      };
    }
  }, [mode]);

  return (
    <div
      onClick={onClick}
      className={`relative flex items-center justify-center cursor-pointer select-none group touch-manipulation ${className}`}
      style={{ width: size, height: size }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.();
        }
      }}
      aria-label="Maya Voice Sphere Interactive Trigger"
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none drop-shadow-2xl transition-transform duration-300 ease-out group-hover:scale-102 group-active:scale-96"
      />
    </div>
  );
};

export const SiriOrbCanvas = React.memo(SiriOrbCanvasInner);
