import { createStage, NOISE, type Frame } from './gl'

/** A WebGL2 set for the pages where the portrait is part of the scene, not a picture on top of it. */

export interface Shot extends Frame {
  /** The identity being left and the one arriving, -1 at rest, and how far along the change is. */
  from: number
  to: number
  x: number
  /** Where the wheel is, in eighths of a turn. */
  turn: number
  /** The pointer, from -1 to 1 each way, eased. */
  look: [number, number]
}

export interface Target {
  texture: WebGLTexture
  buffer: WebGLFramebuffer
  width: number
  height: number
}

type Uniform = number | readonly number[] | WebGLTexture

const vertex = `#version 300 es
in vec2 v; void main(){gl_Position=vec4(v,0.,1.);}`

/** Points or ribbons: named buffers of numbers, `size` to a vertex, stepping once per instance if `each`. */
export interface Stream {
  buffer: WebGLBuffer
  size: number
  /** How many vertices to skip at the start. */
  skip?: number
  each?: boolean
}

export interface Shape {
  streams: Record<string, Stream>
  count: number
  instances?: number
}

/** What every shader starts with. `p` is measured from the portrait's centre, in wheel widths. */
export const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 res; uniform vec2 mid; uniform float size; uniform float t; uniform float turn;
uniform float from; uniform float to; uniform float x; uniform vec2 look; uniform sampler2D photo;
out vec4 o;
#define PI 3.14159265
${NOISE}
// Holds highlights under a ceiling, so white text stays readable over them.
vec3 hold(vec3 c,float cap,float amount){float l=dot(c,vec3(.21,.72,.07));return c*mix(1.,1./pow(1.+pow(l/cap,4.),.25),amount);}
float fbm3(vec2 p){float v=0.,a=.55;for(int i=0;i<3;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return v;}
vec2 at(){return (gl_FragCoord.xy-mid)/size+1e-5;}
// The portrait: brightness, and how solid it is. The photo point 'c' lands on p=0, and the photo is k tall.
vec2 self(vec2 p,float k,vec2 c,float blur){vec2 u=vec2(c.x+p.x/(k*.9132),c.y-p.y/k);if(u.y<0.||u.x<0.||u.x>1.)return vec2(0.);
  u=clamp(u,vec2(.003),vec2(.997));return vec2(textureLod(photo,vec2(u.x*.5,u.y),blur).r,textureLod(photo,vec2(.5+u.x*.5,u.y),blur).r);}
vec3 film(vec3 c){c=max(c,0.);return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);}
// A smooth read of a small mip, so a wide glow never shows its pixels.
vec4 soft(sampler2D s,vec2 u,float l){vec2 z=vec2(textureSize(s,int(l)));u=u*z-.5;vec2 i=floor(u),f=u-i;vec2 a=f*f,b=a*f;vec2 w0=(1.-3.*f+3.*a-b)/6.,w1=(4.-6.*a+3.*b)/6.,w3=b/6.,w2=1.-w0-w1-w3;
  vec2 g0=w0+w1,g1=w2+w3,h0=(i-.5+w1/g0)/z,h1=(i+1.5+w3/g1)/z;l=floor(l);
  return g0.y*(g0.x*textureLod(s,h0,l)+g1.x*textureLod(s,vec2(h1.x,h0.y),l))+g1.y*(g0.x*textureLod(s,vec2(h0.x,h1.y),l)+g1.x*textureLod(s,h1,l));}
// 1 behind each name while the wheel turns, fading out softly.
float names(vec2 p,float ring,vec2 half_){float m=0.;for(int i=0;i<8;i++){float a=(float(i)+turn)*PI/4.;vec2 q=(p-ring*vec2(sin(a),cos(a)))/half_;m=max(m,exp(-pow(dot(q,q),1.5)*.6));}return m;}
// Grain, and a soft landing on the page's own colour at the bottom edge.
vec4 print(vec3 c,vec3 page){c=pow(max(c,0.),vec3(1./2.2));c=mix(page,c,smoothstep(0.,.13,gl_FragCoord.y/res.y));return vec4(c+(hash(gl_FragCoord.xy+fract(t)*60.)-.5)*.018,1.);}
`

export class Studio {
  private units = 0
  constructor(
    readonly gl: WebGL2RenderingContext,
    readonly photo: WebGLTexture,
  ) {}

  target(width: number, height: number, tiles = false): Target {
    const { gl } = this
    const wrap = tiles ? gl.REPEAT : gl.MIRRORED_REPEAT
    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(width, height))) + 1, gl.RGBA16F, width, height)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
    const buffer = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    return { texture, buffer, width, height }
  }

  drop(target: Target) {
    this.gl.deleteTexture(target.texture)
    this.gl.deleteFramebuffer(target.buffer)
  }

  buffer(data: Float32Array) {
    const { gl } = this
    const b = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    return b
  }

  /** Compiles a pair of shaders. `run` sets the uniforms and draws, to the screen or a target. */
  private program(vertex: string, fragment: string) {
    const { gl } = this
    const program = gl.createProgram()!
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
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
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(program))
    const at = new Map<string, WebGLUniformLocation | null>()
    const run = (uniforms: Record<string, Uniform>, into: Target | undefined, draw: () => void) => {
      gl.useProgram(program)
      this.units = 0
      for (const [name, value] of Object.entries(uniforms)) {
        if (!at.has(name)) at.set(name, gl.getUniformLocation(program, name))
        const l = at.get(name)!
        if (typeof value === 'number') gl.uniform1f(l, value)
        else if (value instanceof WebGLTexture) {
          gl.activeTexture(gl.TEXTURE0 + this.units)
          gl.bindTexture(gl.TEXTURE_2D, value)
          gl.uniform1i(l, this.units++)
        } else {
          const v = value as number[]
          if (v.length === 2) gl.uniform2fv(l, v)
          else if (v.length === 3) gl.uniform3fv(l, v)
          else gl.uniform4fv(l, v)
        }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, into?.buffer ?? null)
      gl.viewport(0, 0, into?.width ?? gl.drawingBufferWidth, into?.height ?? gl.drawingBufferHeight)
      draw()
      if (into) {
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, into.texture)
        gl.generateMipmap(gl.TEXTURE_2D)
      }
    }
    return { program, run }
  }

  /** A fragment shader over the whole screen or target. */
  pass(fragment: string) {
    const { gl } = this
    const { run } = this.program(vertex, fragment)
    return (uniforms: Record<string, Uniform>, into?: Target) => run(uniforms, into, () => gl.drawArrays(gl.TRIANGLES, 0, 3))
  }

  /** Many small things at once. `prepare` sets blending or depth, which are put back afterwards. */
  swarm(vertex: string, fragment: string, mode: 'points' | 'strip', prepare: (gl: WebGL2RenderingContext) => void) {
    const { gl } = this
    const { program, run } = this.program(vertex, fragment)
    const layout = gl.createVertexArray()!
    return (uniforms: Record<string, Uniform>, shape: Shape, into?: Target) =>
      run(uniforms, into, () => {
        gl.bindVertexArray(layout)
        for (const [name, { buffer, size, skip = 0, each }] of Object.entries(shape.streams)) {
          const l = gl.getAttribLocation(program, name)
          if (l < 0) continue
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
          gl.enableVertexAttribArray(l)
          gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, skip * size * 4)
          gl.vertexAttribDivisor(l, each ? 1 : 0)
        }
        prepare(gl)
        if (mode === 'points') gl.drawArrays(gl.POINTS, 0, shape.count)
        else gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, shape.count, shape.instances ?? 1)
        gl.disable(gl.BLEND)
        gl.disable(gl.DEPTH_TEST)
        gl.bindVertexArray(null)
      })
  }

  /** The uniforms HEAD declares. */
  common(f: Shot): Record<string, Uniform> {
    return {
      res: [f.width, f.height],
      mid: f.centre,
      size: f.size,
      t: f.time,
      turn: f.turn,
      from: f.from,
      to: f.to,
      x: f.x,
      look: f.look,
      photo: this.photo,
    }
  }
}

/**
 * Sets up the canvas, the portrait and the timing of each change, then hands every frame to
 * `scene`. Once the portrait is drawn the canvas is marked ready, so the page can hide its own.
 */
export function createStudio(
  canvas: HTMLCanvasElement,
  wheel: HTMLElement,
  turn: { current: number },
  still: boolean,
  seconds: number,
  scene: (studio: Studio) => (shot: Shot) => void,
) {
  let from = -1
  let to = -1
  let next = -1
  let x = 1
  let last = 0
  let loaded = false
  const aim = [0, 0]
  const look: [number, number] = [0, 0]
  const move = (e: PointerEvent) => {
    aim[0] = (e.clientX / innerWidth) * 2 - 1
    aim[1] = 1 - (e.clientY / innerHeight) * 2
  }
  if (!still) addEventListener('pointermove', move, { passive: true })
  const image = new Image()

  const stage = createStage(
    canvas,
    wheel,
    still,
    (base) => {
      const gl = base as WebGL2RenderingContext
      if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null
      const photo = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, photo)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0]))
      image.onload = () => {
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, photo)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.generateMipmap(gl.TEXTURE_2D)
        loaded = true
        stage?.refresh()
      }
      const draw = scene(new Studio(gl, photo))
      return (f) => {
        const step = still ? 1 : Math.min(0.05, Math.max(0, f.time - last))
        last = f.time
        // A change of mind hurries the change already under way.
        x = Math.min(1, x + step / (next === to ? seconds : 0.45))
        if (x === 1 && next !== to) {
          from = to
          to = next
          x = still ? 1 : 0
        }
        for (let i = 0; i < 2; i++) look[i] += (aim[i] - look[i]) * Math.min(1, step * 2)
        draw({ ...f, from, to, x, turn: turn.current, look })
        if (loaded) canvas.dataset.ready = ''
      }
    },
    true,
    'webgl2',
  )
  image.src = '/zen/self.webp'
  if (!stage) return null
  return {
    show(mode: number) {
      next = mode
      stage.refresh()
    },
    stop() {
      image.onload = null
      delete canvas.dataset.ready
      removeEventListener('pointermove', move)
      stage.stop()
    },
  }
}
