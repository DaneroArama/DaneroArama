import { useEffect, useRef, useState } from 'react';

interface WhiteFloodCanvasProps {
  /** Starts the upward ivory flood when flipped to true. */
  active: boolean;
  /** Total rise time in milliseconds. */
  durationMs?: number;
  className?: string;
}

const VERTEX_SHADER = `
attribute vec2 aPos;
varying vec2 vUv;

void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform float uProgress;

float hash(vec2 p) {
  // Sin-based hash stays continuous and artifact-free across drivers (the
  // fract-multiply variant produced blocky wedges on Intel ANGLE).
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
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    value += amp * noise(p);
    p = rot * p * 2.03 + 17.3;
    amp *= 0.5;
  }
  // Normalise back to roughly 0..1 so the edge thresholds stay consistent.
  return value * 1.066667;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float t = uTime;

  // Domain-warped fluid fields: broad billows plus fine fire/water licks.
  vec2 q = vec2(
    fbm(p * 1.5 + vec2(0.0, t * 0.24)),
    fbm(p * 1.5 + vec2(5.2, 1.3) - vec2(0.0, t * 0.2))
  );
  float r = fbm(p * 2.0 + 1.7 * q + vec2(1.7, 9.2) + t * 0.18);
  float billow = fbm(p * 1.45 + 1.45 * q + vec2(r * 1.6, -r * 1.3 - t * 0.14));
  float fine = fbm(p * 3.5 + 1.8 * q + vec2(t * 0.24 - r, -t * 0.3 + r));

  float rise = smoothstep(0.0, 1.0, uProgress);
  float front = mix(-0.16, 1.15, pow(rise, 0.9));

  // The leading edge bends and breathes as it climbs up the page.
  float amp = 0.14 + mix(0.12, 0.4, sin(rise * 3.14159));
  float wibble =
    (billow - 0.5) * amp +
    (fine - 0.5) * amp * 0.45 +
    sin(p.x * 5.5 + t * 2.2) * 0.028;
  // Positive dy means this pixel is already behind the rising front.
  float dy = front + wibble - uv.y;

  float body = smoothstep(-0.025, 0.075, dy);

  // Luminous tendrils leap ahead of the main liquid body like white fire.
  float tongueField = fine * 0.72 + billow * 0.46;
  float tendril = smoothstep(0.62, 0.9, tongueField) * smoothstep(-0.34, -0.02, dy);
  float lace = smoothstep(0.52, 0.78, fine + billow * 0.25) * smoothstep(-0.13, 0.01, dy);
  float cover = clamp(max(body, max(tendril * 0.92, lace * 0.8)), 0.0, 1.0);

  // Ivory, pearl and warm shadow veins keep the flood painterly rather than flat.
  float sheen = smoothstep(0.28, 0.78, fine * 0.65 + billow * 0.62);
  vec3 cream = vec3(0.952, 0.932, 0.892);
  vec3 pearl = vec3(1.0, 0.992, 0.972);
  vec3 col = mix(cream, pearl, clamp(sheen * 0.8 + 0.16, 0.0, 1.0));

  float rim = smoothstep(0.0, 0.055, dy) * (1.0 - smoothstep(0.05, 0.22, dy));
  col = mix(col, vec3(1.03, 1.02, 1.0), rim * 0.65);

  float deep = 1.0 - smoothstep(0.22, 0.55, fine * 0.65 + billow * 0.5);
  col = mix(col, vec3(0.875, 0.862, 0.832), deep * body * 0.24);

  // Land exactly on the awakening paper colour (#f6f2e8) for a seamless cut.
  float done = smoothstep(0.9, 1.0, uProgress);
  vec3 paper = vec3(0.9647, 0.9490, 0.9098);
  col = mix(col, paper, done);

  float alpha = clamp(max(cover, done), 0.0, 1.0);
  // Premultiplied output so soft edges composite cleanly on the dark deck.
  gl_FragColor = vec4(col * alpha, alpha);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Full-viewport WebGL ivory flood. The shader renders a domain-warped liquid /
 * white-fire front that climbs from the bottom of the viewport and settles on
 * the exact bone-white paper colour of the oracle's awakening scene.
 */
export function WhiteFloodCanvas({
  active,
  durationMs = 1250,
  className = '',
}: WhiteFloodCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!active) return;
    if (failed) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      setFailed(true);
      return;
    }

    const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram();

    if (!vertex || !fragment || !program) {
      setFailed(true);
      return;
    }

    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      setFailed(true);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, 'aPos');
    const uRes = gl.getUniformLocation(program, 'uRes');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uProgress = gl.getUniformLocation(program, 'uProgress');

    gl.useProgram(program);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);

    const resize = () => {
      // Render at full CSS density (capped at 1.5x) so the fine fire/water
      // tendrils stay crisp.
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.floor(window.innerWidth * scale));
      const height = Math.max(1, Math.floor(window.innerHeight * scale));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
    };

    const draw = (progress: number, elapsedSeconds: number) => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsedSeconds);
      gl.uniform1f(uProgress, progress);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      const progress = Math.min(1, elapsed / durationMs);
      draw(progress, elapsed / 1000);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    // Paint the first transparent frame so the canvas is ready before the flood.
    draw(0, 0);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [active, durationMs, failed]);

  if (failed) {
    return (
      <div
        aria-hidden="true"
        className={`da-flood-fallback pointer-events-none fixed inset-0 z-10 overflow-hidden ${className}`}
      >
        {active && (
          <div
            className="da-flood-fallback-sheet"
            style={{ animationDuration: `${durationMs}ms` }}
          >
            <div className="da-flood-fallback-wave" />
          </div>
        )}
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-10 h-full w-full ${className}`}
    />
  );
}
