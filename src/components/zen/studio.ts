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

/** What every shader starts with. `p` is measured from the portrait's centre, in wheel widths. */
export const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 res; uniform vec2 mid; uniform float size; uniform float t; uniform float turn;
uniform float from; uniform float to; uniform float x; uniform vec2 look; uniform sampler2D photo;
out vec4 o;
#define PI 3.14159265
${NOISE}
float fbm3(vec2 p){float v=0.,a=.55;for(int i=0;i<3;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return v;}
vec2 at(){return (gl_FragCoord.xy-mid)/size+1e-5;}
// The portrait: brightness, and how solid it is. The photo point 'c' lands on p=0, and the photo is k tall.
vec2 self(vec2 p,float k,vec2 c,float blur){vec2 u=vec2(c.x+p.x/(k*.9132),c.y-p.y/k);if(u.y<0.||u.x<0.||u.x>1.)return vec2(0.);
  u=clamp(u,vec2(.003),vec2(.997));return vec2(textureLod(photo,vec2(u.x*.5,u.y),blur).r,textureLod(photo,vec2(.5+u.x*.5,u.y),blur).r);}
vec3 film(vec3 c){c=max(c,0.);return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);}
// 1 behind each name while the wheel turns, fading out softly.
float names(vec2 p,float ring,vec2 half_){float m=0.;for(int i=0;i<8;i++){float a=(float(i)+turn)*PI/4.;vec2 q=(p-ring*vec2(sin(a),cos(a)))/half_;m=max(m,exp(-pow(dot(q,q),1.5)*.6));}return m;}
// Grain, and a soft landing on the page colour at the bottom edge.
vec4 print(vec3 c){c=pow(max(c,0.),vec3(1./2.2));c=mix(vec3(.024,.043,.067),c,smoothstep(0.,.13,gl_FragCoord.y/res.y));return vec4(c+(hash(gl_FragCoord.xy+fract(t)*60.)-.5)*.018,1.);}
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

  /** Compiles a fragment shader and returns a function that draws it to the screen or a target. */
  pass(fragment: string) {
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
    const at = new Map<string, WebGLUniformLocation | null>()
    return (uniforms: Record<string, Uniform>, into?: Target) => {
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
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (into) {
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, into.texture)
        gl.generateMipmap(gl.TEXTURE_2D)
      }
    }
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
