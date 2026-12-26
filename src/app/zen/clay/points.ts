import { createPass, createStage, NOISE } from '@/components/zen/gl'
import { build } from '@/components/zen/forms'

const vertex = `
precision highp float;
attribute vec4 a; attribute vec4 b; attribute vec4 s;
uniform vec2 res; uniform vec2 mid; uniform float size; uniform float t; uniform float x; uniform float turn; uniform vec2 look; uniform float glow;
uniform vec3 a0; uniform vec3 a1; uniform vec3 b0; uniform vec3 b1;
varying vec4 tint;
void main(){
  // Each grain leaves in its own time, drifts, and finds its new place.
  float e=clamp(x*1.55-s.x*.55,0.,1.);e=e*e*e*(e*(e*6.-15.)+10.);
  vec3 p=mix(a.xyz,b.xyz,e);float air=sin(3.14159*e);
  p+=air*(.11+.17*s.y)*vec3(sin(p.y*5.+t*.7+s.z*6.),cos(p.x*4.-t*.6+s.w*6.),sin(p.x*3.+p.y*3.+s.x*6.));
  p+=.0022*vec3(sin(t*.8+s.x*40.),cos(t*.7+s.y*40.),sin(t*.6+s.z*40.));
  float yaw=.24*sin(t*.17)+look.x*.20;float pitch=.05*sin(t*.13)-look.y*.10;
  p.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*p.xz;p.yz=mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch))*p.yz;
  float k=2.3/(2.3-p.z);vec2 q=p.xy*k;
  gl_Position=vec4((mid+q*size)/res*2.-1.,0.,1.);
  float blur=abs(p.z+.02);float d=size*k*(.0019+.0022*pow(s.y,6.)+.0115*blur*blur*(.4+s.w));d=max(d,1.4);
  gl_PointSize=min(d*1.9,60.);
  vec3 c=mix(mix(a0,a1,a.w),mix(b0,b1,b.w),e);
  float light=.34+1.25*pow(s.z,5.);light*=.9+.1*sin(t*2.+s.w*60.);
  // Grains step back from the names and the text, so both can be read.
  float m=0.;for(int i=0;i<8;i++){float an=(float(i)+turn)*.7853982;vec2 u=(q-.41*vec2(sin(an),cos(an)))/vec2(.115,.050);m=max(m,exp(-pow(dot(u,u),1.6)*.6));}
  float words=1.-.90*m;vec2 g=gl_Position.xy;words*=1.-.80*smoothstep(-.34,-.62,g.y)*smoothstep(.30,.48,abs(g.x));words*=1.-.75*smoothstep(.84,.90,g.y);
  tint=vec4(c,light*glow*words*pow(size*.0024/d,1.55));
}`
const point = `
precision mediump float; varying vec4 tint;
void main(){vec2 u=gl_PointCoord*2.-1.;float r=dot(u,u);if(r>1.)discard;gl_FragColor=vec4(tint.rgb*tint.a*exp(-r*3.2)*(1.-r),1.);}`
const room = `
precision highp float; uniform vec2 res; uniform vec2 mid; uniform float size; uniform float t; uniform vec3 hue;
${NOISE}
void main(){vec2 p=(gl_FragCoord.xy-mid)/size;float r=length(p*vec2(.8,1.));vec3 c=vec3(.0035,.0042,.0065)+hue*(.036*exp(-r*r*2.4)+.012*fbm(p*1.3+t*.015)*exp(-r));
  c=pow(c,vec3(1./2.2));c=mix(vec3(.024,.043,.067),c,smoothstep(0.,.14,gl_FragCoord.y/res.y));gl_FragColor=vec4(c+(hash(gl_FragCoord.xy+fract(t)*60.)-.5)*.014,1.);}`

type RGB = [number, number, number]
/** Two tones for each form, starting with the lump at rest. */
const tones: [RGB, RGB][] = [
  [[0.72, 0.5, 0.36], [1, 0.86, 0.7]],
  [[1, 0.26, 0.08], [1, 0.72, 0.32]],
  [[0.86, 0.34, 0.14], [1, 0.74, 0.44]],
  [[0.78, 0.4, 0.16], [0.46, 0.86, 0.26]],
  [[0.26, 0.44, 1], [0.82, 0.9, 1]],
  [[0.34, 0.2, 1], [1, 0.32, 0.66]],
  [[0.95, 0.3, 0.09], [1, 0.82, 0.48]],
  [[1, 0.2, 0.42], [1, 0.78, 0.8]],
  [[1, 0.5, 0.13], [0.98, 0.2, 0.42]],
]

export function createPoints(canvas: HTMLCanvasElement, wheel: HTMLElement, turn: { current: number }, still: boolean) {
  const n = innerWidth < 760 ? 46000 : 90000
  let from = -1
  let to = -1
  let next = -1
  let x = 1
  let last = 0
  const look = [0, 0]
  const eased = [0, 0]
  const move = (e: PointerEvent) => {
    look[0] = (e.clientX / innerWidth) * 2 - 1
    look[1] = 1 - (e.clientY / innerHeight) * 2
  }
  if (!still) addEventListener('pointermove', move, { passive: true })

  const stage = createStage(canvas, wheel, still, (gl) => {
    const back = createPass(gl, room)
    const quad = gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer
    const program = gl.createProgram()!
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, point],
    ] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader))
      gl.attachShader(program, shader)
    }
    ;['a', 'b', 's'].forEach((name, i) => gl.bindAttribLocation(program, i, name))
    gl.linkProgram(program)
    if (!back || !gl.getProgramParameter(program, gl.LINK_STATUS)) return null
    const at = (name: string) => gl.getUniformLocation(program, name)
    const u = Object.fromEntries(['res', 'mid', 'size', 't', 'x', 'turn', 'look', 'glow', 'a0', 'a1', 'b0', 'b1'].map((k) => [k, at(k)]))

    const made = new Map<number, WebGLBuffer>()
    const buffer = (data: Float32Array) => {
      const b = gl.createBuffer()!
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      return b
    }
    const form = (mode: number) => {
      if (!made.has(mode)) made.set(mode, buffer(build(mode, n)))
      return made.get(mode)!
    }
    const seeds = new Float32Array(n * 4)
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random()
    const s = buffer(seeds)

    return (f) => {
      const step = still ? 1 : Math.min(0.05, Math.max(0, f.time - last))
      last = f.time
      x = Math.min(1, x + step / (next === to ? 2.5 : 0.5))
      if (x === 1 && next !== to) {
        from = to
        to = next
        x = still ? 1 : 0
      }
      for (let i = 0; i < 2; i++) eased[i] += (look[i] - eased[i]) * Math.min(1, step * 2.4)
      const [a, b] = [tones[from + 1], tones[to + 1]]
      gl.viewport(0, 0, f.width, f.height)
      gl.disable(gl.BLEND)
      gl.disableVertexAttribArray(1)
      gl.disableVertexAttribArray(2)
      gl.bindBuffer(gl.ARRAY_BUFFER, quad)
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
      back.set('res', f.width, f.height)
      back.set('mid', ...f.centre)
      back.set('size', f.size)
      back.set('t', f.time)
      back.set('hue', ...(a[0].map((v, i) => v + (b[0][i] - v) * x) as RGB))
      back.draw()

      gl.useProgram(program)
      ;[form(from), form(to), s].forEach((data, i) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, data)
        gl.enableVertexAttribArray(i)
        gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0)
      })
      gl.uniform2f(u.res, f.width, f.height)
      gl.uniform2f(u.mid, ...f.centre)
      gl.uniform1f(u.size, f.size)
      gl.uniform1f(u.t, f.time)
      gl.uniform1f(u.x, x)
      gl.uniform1f(u.turn, turn.current)
      gl.uniform2f(u.look, eased[0], eased[1])
      gl.uniform1f(u.glow, n < 60000 ? 1.5 : 1)
      gl.uniform3f(u.a0, ...a[0])
      gl.uniform3f(u.a1, ...a[1])
      gl.uniform3f(u.b0, ...b[0])
      gl.uniform3f(u.b1, ...b[1])
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.drawArrays(gl.POINTS, 0, n)
    }
  }, true)
  if (!stage) return null
  return {
    show(mode: number) {
      next = mode
      stage.refresh()
    },
    stop() {
      removeEventListener('pointermove', move)
      stage.stop()
    },
  }
}
