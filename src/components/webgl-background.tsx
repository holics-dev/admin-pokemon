import { useEffect, useRef } from "react"

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_isDark;

  #define PI 3.14159265359

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));

    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p);
      p *= 2.0;
      amplitude *= 0.5;
    }
    return value;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution;
    float aspect = u_resolution.x / u_resolution.y;
    vec2 p = vec2(uv.x * aspect, uv.y);

    float t = u_time * 0.15;

    float n1 = fbm(p * 2.0 + vec2(t * 0.7, t * 0.3));
    float n2 = fbm(p * 3.0 + vec2(-t * 0.5, t * 0.8) + n1 * 0.5);
    float n3 = fbm(p * 1.5 + vec2(t * 0.3, -t * 0.6) + n2 * 0.3);

    float pattern = n1 * 0.4 + n2 * 0.35 + n3 * 0.25;

    // Brand green: #2DD4A8 = rgb(45, 212, 168) normalized
    vec3 green1 = vec3(0.176, 0.831, 0.659);  // Primary green
    vec3 green2 = vec3(0.110, 0.580, 0.502);  // Darker teal
    vec3 green3 = vec3(0.220, 0.920, 0.720);  // Lighter mint

    // Dark theme
    vec3 darkBg = vec3(0.055, 0.055, 0.067);  // #0E0E11
    vec3 darkC1 = mix(darkBg, green2 * 0.25, smoothstep(0.3, 0.7, pattern));
    vec3 darkC2 = mix(darkC1, green1 * 0.15, smoothstep(0.5, 0.9, n2));
    vec3 darkResult = mix(darkC2, green3 * 0.08, smoothstep(0.4, 0.8, n3));

    // Floating orbs (subtle glowing spots)
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      vec2 orbPos = vec2(
        0.5 * aspect + cos(t * (0.3 + fi * 0.15) + fi * 1.5) * 0.3 * aspect,
        0.5 + sin(t * (0.2 + fi * 0.12) + fi * 2.1) * 0.3
      );
      float dist = length(p - orbPos);
      float glow = exp(-dist * dist * 8.0) * 0.12;
      darkResult += green1 * glow * (0.7 + 0.3 * sin(t + fi));
    }

    // Grid lines (very subtle)
    float gridX = abs(fract(uv.x * 30.0) - 0.5);
    float gridY = abs(fract(uv.y * 30.0) - 0.5);
    float grid = smoothstep(0.48, 0.5, gridX) + smoothstep(0.48, 0.5, gridY);
    darkResult += green2 * grid * 0.02 * (0.5 + 0.5 * sin(t * 2.0 + uv.y * 10.0));

    // Vignette
    float vignette = 1.0 - length(uv - 0.5) * 0.8;
    darkResult *= vignette;

    // Light theme
    vec3 lightBg = vec3(0.965, 0.965, 0.975);
    vec3 lightC1 = mix(lightBg, green1 * 0.12 + vec3(0.9), smoothstep(0.3, 0.7, pattern));
    vec3 lightC2 = mix(lightC1, green2 * 0.08 + vec3(0.92), smoothstep(0.5, 0.9, n2));
    vec3 lightResult = mix(lightC2, green3 * 0.06 + vec3(0.94), smoothstep(0.4, 0.8, n3));

    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      vec2 orbPos = vec2(
        0.5 * aspect + cos(t * (0.3 + fi * 0.15) + fi * 1.5) * 0.3 * aspect,
        0.5 + sin(t * (0.2 + fi * 0.12) + fi * 2.1) * 0.3
      );
      float dist = length(p - orbPos);
      float glow = exp(-dist * dist * 8.0) * 0.08;
      lightResult += green1 * glow * (0.5 + 0.2 * sin(t + fi));
    }

    lightResult += green2 * grid * 0.01 * (0.5 + 0.5 * sin(t * 2.0 + uv.y * 10.0));
    lightResult *= (0.95 + vignette * 0.05);

    vec3 color = mix(lightResult, darkResult, u_isDark);

    gl_FragColor = vec4(color, 1.0);
  }
`

function createShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createProgram(gl: WebGLRenderingContext, vs: WebGLShader, fs: WebGLShader) {
  const program = gl.createProgram()
  if (!program) return null
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  return program
}

export function WebGLBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: false,
    })
    if (!gl) return

    const vs = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
    const fs = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    if (!vs || !fs) return

    const program = createProgram(gl, vs, fs)
    if (!program) return

    const positionLocation = gl.getAttribLocation(program, "a_position")
    const resolutionLocation = gl.getUniformLocation(program, "u_resolution")
    const timeLocation = gl.getUniformLocation(program, "u_time")
    const isDarkLocation = gl.getUniformLocation(program, "u_isDark")

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )

    let animationId: number
    const startTime = performance.now()

    function resize() {
      if (!canvas) return
      const dpr = Math.min(window.devicePixelRatio, 1.5)
      const width = canvas.clientWidth * dpr
      const height = canvas.clientHeight * dpr
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
    }

    function render() {
      if (!gl || !canvas || !program) return

      resize()
      gl.viewport(0, 0, canvas.width, canvas.height)

      gl.useProgram(program)

      gl.enableVertexAttribArray(positionLocation)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0)

      gl.uniform2f(resolutionLocation, canvas.width, canvas.height)
      gl.uniform1f(timeLocation, (performance.now() - startTime) / 1000)

      const isDark = document.documentElement.classList.contains("dark") ? 1.0 : 0.0
      gl.uniform1f(isDarkLocation, isDark)

      gl.drawArrays(gl.TRIANGLES, 0, 6)

      animationId = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(animationId)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      gl.deleteBuffer(buffer)
    }
  }, [])

  return <canvas ref={canvasRef} className="fixed inset-0 -z-10 h-full w-full" aria-hidden="true" />
}
