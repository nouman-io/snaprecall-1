import { useEffect, useRef } from 'react';

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

// Domain-warped fBM cloud shader inspired by the sky-and-cloud live voice orb.
const FRAG = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  float aspect = u_res.x / max(u_res.y, 1.0);
  // Keep swirling cloud proportions balanced on both tall mobile and wide desktop screens.
  vec2 scale = aspect < 1.0 ? vec2(1.0, 1.0 / aspect) * 1.35 : vec2(aspect, 1.0) * 1.9;
  vec2 p = (uv - 0.5) * scale;

  float t = u_time * 0.14;
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(4.2 - t * 0.7, 1.8)));
  vec2 r = vec2(
    fbm(p + 1.8 * q + vec2(1.7 + t * 0.5, 9.2 - t * 0.4)),
    fbm(p + 1.8 * q + vec2(8.3 - t * 0.35, 2.8 + t * 0.55))
  );
  float cloud = fbm(p + 1.65 * r);

  // Deeper sky blue toward the top-left, bright airy clouds swirling below.
  float skyBias = smoothstep(0.05, 0.95, uv.y * 0.88 + (1.0 - uv.x) * 0.22);
  float wisp = smoothstep(0.28, 0.76, cloud + (1.0 - skyBias) * 0.32);

  vec3 deepSky = vec3(0.11, 0.47, 0.99);
  vec3 midSky = vec3(0.45, 0.72, 0.99);
  vec3 whiteCloud = vec3(0.97, 0.985, 1.0);

  vec3 base = mix(midSky, deepSky, skyBias * 0.82);
  vec3 col = mix(base, whiteCloud, wisp * 0.88);
  // Keep text readable by softening the extreme deep blue saturation slightly.
  col = mix(col, vec3(0.95, 0.975, 1.0), 0.18);

  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function SkyCloudBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    const resLoc = gl.getUniformLocation(prog, 'u_res');
    const timeLoc = gl.getUniformLocation(prog, 'u_time');

    gl.useProgram(prog);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    // Half-res on desktop, slightly lower on narrow mobile for silky 60fps soft clouds.
    let lastW = 0;
    const resize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // Ignore tiny mobile URL-bar height shifts to prevent cloud flicker while scrolling.
      if (lastW === vw && Math.abs(canvas.height - Math.floor(vh * (vw < 768 ? 0.4 : 0.5))) < 60) {
        return;
      }
      lastW = vw;
      const scale = vw < 768 ? 0.4 : 0.5;
      const w = Math.max(1, Math.floor(vw * scale));
      const h = Math.max(1, Math.floor(vh * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(resLoc, w, h);
    };

    const draw = (timeSec: number) => {
      gl.uniform1f(timeLoc, timeSec);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    resize();
    window.addEventListener('resize', resize);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      draw(2.4);
      return () => {
        window.removeEventListener('resize', resize);
        gl.deleteBuffer(buf);
        gl.deleteProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      };
    }

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      draw((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-[100dvh] pointer-events-none z-0"
    />
  );
}
