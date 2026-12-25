/** The small amount of WebGL the living backgrounds share. */

export interface Frame {
  /** Seconds, frozen when the visitor prefers reduced motion. */
  time: number
  width: number
  height: number
  /** Pixels the portrait's centre sits at, from the bottom left. */
  centre: [number, number]
  /** Pixel size of the wheel. */
  size: number
}

export interface Pass {
  set: (name: string, ...v: number[]) => void
  draw: () => void
}

export function createPass(gl: WebGLRenderingContext, fragment: string): Pass | null {
  const program = gl.createProgram()!
  for (const [type, source] of [
    [gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}'],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
  }
  gl.bindAttribLocation(program, 0, 'v')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  const at = new Map<string, WebGLUniformLocation | null>()
  return {
    set(name, ...v) {
      gl.useProgram(program)
      if (!at.has(name)) at.set(name, gl.getUniformLocation(program, name))
      const l = at.get(name)!
      if (v.length === 1) gl.uniform1f(l, v[0])
      else if (v.length === 2) gl.uniform2f(l, v[0], v[1])
      else gl.uniform3f(l, v[0], v[1], v[2])
    },
    draw() {
      gl.useProgram(program)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}

/**
 * Runs `draw` while the canvas is on screen. With reduced motion it only draws when
 * something changes. Returns nothing if WebGL is missing; the page's ground colour stands in.
 * With `ease`, a machine that can't keep up is given fewer pixels until it can.
 */
export function createStage(
  canvas: HTMLCanvasElement,
  wheel: HTMLElement,
  still: boolean,
  setup: (gl: WebGLRenderingContext) => ((frame: Frame) => void) | null,
  ease = false,
  context: 'webgl' | 'webgl2' = 'webgl',
) {
  const gl = canvas.getContext(context, { antialias: false, alpha: false }) as WebGLRenderingContext | null
  if (!gl) return null
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const draw = setup(gl)
  if (!draw) return null

  const size: Omit<Frame, 'time'> = { width: 1, height: 1, centre: [0, 0], size: 1 }
  let raf = 0
  let visible = true
  let detail = 1
  let last = 0
  let frames = 0
  let spent = 0
  const pace = (now: number) => {
    const gap = now - last
    last = now
    if (gap > 250) return
    spent += gap
    if (++frames < 30) return
    if (spent / frames > 20 && detail > 0.5) {
      detail = Math.max(0.5, detail * 0.82)
      measure()
    }
    frames = spent = 0
  }
  const loop = (now: number) => {
    if (ease && !still) pace(now)
    draw({ time: still ? 40 : now / 1000, ...size })
    if (visible && !still) raf = requestAnimationFrame(loop)
  }
  const refresh = () => {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(loop)
  }
  const measure = () => {
    const a = canvas.getBoundingClientRect()
    const b = wheel.getBoundingClientRect()
    // Enough pixels for crisp stars, few enough for an older phone.
    const k = Math.min(devicePixelRatio, 1.5, Math.sqrt(2.4e6 / (a.width * a.height))) * detail
    canvas.width = size.width = Math.max(1, Math.round(a.width * k))
    canvas.height = size.height = Math.max(1, Math.round(a.height * k))
    size.centre = [(b.left + b.width / 2 - a.left) * k, (a.bottom - b.top - b.height / 2) * k]
    size.size = b.width * k
  }
  const sizer = new ResizeObserver(() => {
    measure()
    refresh()
  })
  sizer.observe(canvas)
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) refresh()
  })
  watcher.observe(canvas)
  return {
    refresh,
    stop() {
      cancelAnimationFrame(raf)
      sizer.disconnect()
      watcher.disconnect()
    },
  }
}

export const NOISE = `
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<6;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return v;}
// Holds highlights under a ceiling, so white text stays readable over them.
vec3 hold(vec3 c,float cap,float amount){float l=dot(c,vec3(.21,.72,.07));return c*mix(1.,1./pow(1.+pow(l/cap,4.),.25),amount);}
// 1 behind each of the eight words on the wheel, fading out softly.
float behindWords(vec2 p){float m=0.;for(int i=0;i<8;i++){float a=float(i)*.7853982;vec2 q=(p-.41*vec2(sin(a),cos(a)))/vec2(.105,.045);m=max(m,exp(-pow(dot(q,q),1.5)*.5));}return m;}
`
