// A dry garden drawn in one shader pass: raked sand, rings around the centre, eight stones.
export const vertex = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`

export const fragment = `
precision highp float;
uniform vec2 res;      // canvas size, css px
uniform float dpr;
uniform vec2 mid;      // wheel centre, css px
uniform float ring;    // radius where the circular raking ends
uniform float inner;   // portrait radius
uniform float gap;     // distance between rake lines
uniform vec3 stones[8];// x, y, radius
uniform float awake[8];// 0..1, how far a stone's ripples have spread

float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p){return .5*noise(p)+.25*noise(p*2.1)+.125*noise(p*4.3)+.0625*noise(p*8.7);}

// Distance to the edge of a stone. Each is a slightly lumpy, turned oval.
float stone(vec2 p,float r,float seed){
  float a=seed*2.4,c=cos(a),s=sin(a);
  p=mat2(c,-s,s,c)*p;p.y*=1.16+.1*sin(seed*5.);
  float t=atan(p.y,p.x);
  return length(p)-r*(1.+.055*sin(2.*t+seed*3.)+.04*sin(3.*t+seed*7.));
}

void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y*dpr-gl_FragCoord.y)/dpr;
  vec2 light=normalize(vec2(-.62,-.78));

  // Straight rows by default, circles around the centre.
  float field=p.y; vec2 dir=vec2(0.,1.);
  vec2 q=p-mid; float dc=length(q);
  if(dc<ring){field=dc-inner;dir=q/dc;}

  float near=1e4; vec2 np=vec2(0.); float nr=1.,ns=0.,shade=0.;
  for(int i=0;i<8;i++){
    vec2 o=p-stones[i].xy; float r=stones[i].z,id=float(i)+1.;
    float d=stone(o,r,id);
    float reach=gap*(2.+3.*awake[i]);
    if(d<reach&&d<near){
      field=d;
      dir=normalize(vec2(stone(o+vec2(.5,0.),r,id)-d,stone(o+vec2(0.,.5),r,id)-d));
    }
    if(d<near){near=d;np=o;nr=r;ns=id;}
    float sh=stone(o+light*r*.34,r,id);
    shade=max(shade,1.-smoothstep(-r*.22,r*.2,sh));
  }

  // The rake fades to smooth sand at the top and bottom edges.
  float depth=smoothstep(20.,110.,p.y)*(1.-smoothstep(res.y-150.,res.y-30.,p.y));
  float wave=6.28318*field/gap;
  float slope=-sin(wave)*(.72+.28*cos(wave));
  float lit=dot(slope*dir,light)*depth;
  // Texture eases out too, so the sand meets the flat page below without an edge.
  float rest=1.-smoothstep(res.y-140.,res.y,p.y);
  float grain=(hash(floor(p*dpr)/dpr)-.5)*rest;
  vec3 sand=vec3(.823,.808,.768)*(1.+lit*.135+grain*.07+(fbm(p*.012)-.47)*.07*rest);
  sand*=1.-.05*depth*(.5-.5*cos(wave));
  sand*=1.-.42*shade;

  if(near<0.){
    vec2 u=np/(nr*1.02); float z=sqrt(max(0.,1.-min(1.,dot(u,u))));
    vec3 n=normalize(vec3(u*.95,z+.12));
    float tex=fbm(np*.16+ns*9.);
    n.xy+=(vec2(noise(np*.3+ns),noise(np*.3+ns+40.))-.5)*.3;
    float diff=max(0.,dot(normalize(n),normalize(vec3(light,.85))));
    vec3 rock=mix(vec3(.25,.265,.27),vec3(.42,.43,.415),fract(ns*.37))*(.72+.75*tex);
    float moss=smoothstep(.47,.62,fbm(np*.075+ns*4.)+.1*z)*step(.5,fract(ns*.41));
    rock=mix(rock,vec3(.33,.42,.17)*(.7+.8*noise(np*.8)),moss);
    vec3 c=rock*(.34+1.05*diff);
    sand=mix(sand,c,smoothstep(0.,-1.2,near));
  }
  gl_FragColor=vec4(sand,1.);
}`

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return shader
}

export interface Scene {
  width: number
  height: number
  mid: [number, number]
  ring: number
  inner: number
  gap: number
  stones: number[]
  awake: number[]
}

/** Returns a draw function, or null when WebGL is missing (the page keeps its flat sand). */
export function createSand(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true })
  if (!gl) return null
  const program = gl.createProgram()!
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0)
  const at = (name: string) => gl.getUniformLocation(program, name)

  return (scene: Scene) => {
    const dpr = Math.min(window.devicePixelRatio, 2)
    const w = Math.round(scene.width * dpr)
    const h = Math.round(scene.height * dpr)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    gl.viewport(0, 0, w, h)
    gl.uniform2f(at('res'), scene.width, scene.height)
    gl.uniform1f(at('dpr'), dpr)
    gl.uniform2f(at('mid'), ...scene.mid)
    gl.uniform1f(at('ring'), scene.ring)
    gl.uniform1f(at('inner'), scene.inner)
    gl.uniform1f(at('gap'), scene.gap)
    gl.uniform3fv(at('stones'), scene.stones)
    gl.uniform1fv(at('awake'), scene.awake)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
