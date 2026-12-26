import { build } from '@/components/zen/forms'
import { createStudio, HEAD, type Target } from '@/components/zen/studio'

/** Each drop of ink: how much colour it takes out of the paper, added up in a buffer. */
const vertex = `#version 300 es
precision highp float;
in vec4 a; in vec4 b; in vec4 s;
uniform vec2 res; uniform vec2 mid; uniform float size; uniform float t; uniform float turn; uniform float x; uniform vec2 look; uniform float load; uniform float to;
uniform vec3 a0; uniform vec3 a1; uniform vec3 b0; uniform vec3 b1;
out vec3 ink;
// Slow water. It has no sources or drains, so ink folds into threads and never bunches up.
vec3 curl(vec3 p){return vec3(cos(p.y*1.7+.3*t)-sin(p.z*1.3),cos(p.z*1.9-.2*t)-sin(p.x*1.5),cos(p.x*1.6+1.)-sin(p.y*1.4+.2*t))*.5+vec3(cos(p.y*4.1+2.),cos(p.z*3.7+.4*t),cos(p.x*4.3-1.))*.40+vec3(sin(p.z*9.1),sin(p.x*8.3+.5*t),sin(p.y*8.7))*.13;}
// The middle of the cloud is carried too, and taken off again, so it opens around the portrait.
vec3 carry(vec3 p,float far){vec3 q=p*2.6,m=vec3(0.),z=vec3(0.,0.,2.+.9*to);for(int i=0;i<6;i++){q+=curl(q+z)*far*.36;m+=curl(m+z)*far*.36;}return (q-m*.85)/2.6;}
vec3 pose(vec3 p){float yaw=.17*sin(t*.15)+look.x*.16,pitch=.04*sin(t*.12)-look.y*.07;p.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*p.xz;p.yz=mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch))*p.yz;return p;}
void main(){
  float l=clamp(x*1.9-.28*s.x,0.,1.),g=clamp((x-.40)*1.95-.17*s.y,0.,1.);
  float out_=l*l*(1.6-.6*l),in_=pow(1.-g,2.4);
  // Most of the ink holds; one drop in twelve is always being drawn away.
  float loose=0.;if(s.w>.92){float q=fract(t*.045+s.x*7.);loose=q*.75;}
  float k=smoothstep(.38,.64,x+.10*(s.z-.5));vec3 p;
  if(k<=0.)p=carry(pose(a.xyz),out_*1.25+.012+loose);else if(k>=1.)p=carry(pose(b.xyz),in_*1.25+.012+loose);
  else p=mix(carry(pose(a.xyz),out_*1.25+.012+loose),carry(pose(b.xyz),in_*1.25+.012+loose),k);
  p.y-=.10*(x<1.?out_*(1.-k)-in_*k*.4:0.)+.05*loose;
  float z=2.3/(2.3-p.z);vec2 q=p.xy*z;vec2 c=(mid+q*size)/res*2.-1.;gl_Position=vec4(c,0.,1.);
  float away=max(-p.z,0.);float w=size*z*(.0021+.0062*pow(s.y,9.)+.0050*away);w=max(w,1.3);gl_PointSize=min(w*2.,64.);
  float busy=max(x<1.?sin(3.14159*x):0.,0.);
  vec3 hue=mix(mix(a0,a1,a.w),mix(b0,b1,b.w),k);float full=(.45+.9*s.z*s.z)*(1.-.55*busy)*(1.-smoothstep(.45,.75,loose))*smoothstep(0.,.05,loose+(s.w>.92?0.:1.));
  float m=0.;for(int i=0;i<8;i++){float an=(float(i)+turn)*.7853982;vec2 v=(q-.41*vec2(sin(an),cos(an)))/vec2(.116,.052);m=max(m,exp(-pow(dot(v,v),1.7)*.6));}
  m=max(m*.90,smoothstep(.80,.90,c.y)*.8);if(mid.x/size>.75)m=max(m,.92*smoothstep(-.36,-.60,c.y)*smoothstep(.32,.48,abs(c.x)));else m=max(m,.9*smoothstep(-.42,-.52,q.y));
  ink=hue*full*(1.-m)*load*pow(size*.0021/w,1.35);}`
const drop = `#version 300 es
precision highp float; in vec3 ink; out vec4 o; void main(){vec2 u=gl_PointCoord*2.-1.;float r=dot(u,u);if(r>1.)discard;o=vec4(ink*exp(-r*2.6)*(1.-r),1.);}`

const paper = `${HEAD}
uniform sampler2D ink; uniform float edge;
float fibre(vec2 q){vec2 w=q+.6*vec2(fbm3(q*.9),fbm3(q*.9+5.));return .5*noise(w*vec2(1.,7.))+.5*noise(w*vec2(6.,1.3)+9.);}
void main(){vec2 p=at();vec2 uv=gl_FragCoord.xy/res;vec2 q=p*34.;float grain=.55*fibre(q)+.45*fbm3(q*4.5);
  // Ink creeps along the fibres before it dries.
  vec2 creep=(vec2(noise(p*90.),noise(p*90.+40.))-.5)*.0040*size/res;
  vec3 line=textureLod(ink,uv+creep,0.).rgb;vec3 near=textureLod(ink,uv+creep*3.,3.2).rgb,wide=textureLod(ink,uv+creep*9.,5.4).rgb,far=textureLod(ink,uv+creep*16.,6.6).rgb;
  // A wash dries darkest at its rim.
  float body=dot(wide,vec3(.33));float rim=smoothstep(.030,.075,body)*(1.-smoothstep(.075,.16,body));
  vec3 D=line*(.55+.95*grain)*1.15+near*.34*(.7+.6*grain)+wide*(.44+.75*rim)*(.75+.5*fbm3(p*6.))+far*.36;
  vec3 sheet=vec3(.875,.845,.775)*(1.-.055*(grain-.45)-.030*(fbm(p*2.3+4.)-.5));sheet*=1.-.10*smoothstep(.5,1.5,length(p*vec2(.75,1.)));
  const vec2 C=vec2(.528,.525);const float K=.53;vec2 me=self(p,K,C,0.);float soft=self(p,K,C,3.5).y;
  float low=smoothstep(-.255,-.085,p.y+.055*(fbm3(p*9.)-.5));low*=smoothstep(.255,.185,abs(p.x-.004)+max(-p.y-.08,0.)*.6);float him=me.y*low;
  float l=me.x;vec3 own=-log(max(pow(l,1.75)*1.42+.010,.012))*vec3(.93,.96,1.)*(.86+.26*grain);own=min(own,vec3(3.6));
  // The page stays clean just around him.
  D*=1.-.82*smoothstep(.05,.9,soft*low);D=mix(D,own,him);
  float quiet=names(p,.41,vec2(.12,.056));D*=mix(1.,min(1.,.46/max(max(D.r,D.g),max(D.b,.01))),quiet*(1.-him));
  vec3 c=sheet*exp(-D);c=pow(max(c,0.),vec3(1./2.2))+(hash(gl_FragCoord.xy)-.5)*.012;o=vec4(mix(vec3(240.,235.,226.)/255.,c,smoothstep(0.,.14,uv.y)),1.);}`

type RGB = [number, number, number]
const black: RGB = [1, 0.95, 0.86]
/** What each pigment absorbs, so a high number is a missing colour. Starts with rest. */
const pigments: [RGB, RGB][] = [
  [black, black],
  [[0.9, 0.88, 0.82], [0.07, 0.95, 1.25]],
  [[0.95, 0.95, 0.9], [0.2, 0.86, 1.2]],
  [[1.0, 0.86, 0.95], [0.95, 0.3, 1.1]],
  [[1.25, 0.85, 0.38], [1.15, 0.72, 0.24]],
  [[1.0, 0.98, 0.5], [0.34, 1.1, 0.4]],
  [[0.3, 0.72, 1.1], [0.9, 0.95, 0.95]],
  [[0.12, 1.0, 0.62], [0.1, 0.72, 0.42]],
  [[1.0, 0.95, 0.88], [0.1, 1.15, 0.95]],
]

export function createWash(canvas: HTMLCanvasElement, wheel: HTMLElement, turn: { current: number }, still: boolean) {
  const n = innerWidth < 760 ? 56000 : 130000
  return createStudio(canvas, wheel, turn, still, 4.4, (studio) => {
    const { gl } = studio
    const drops = studio.swarm(vertex, drop, 'points', () => {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
    })
    const sheet = studio.pass(paper)
    const made = new Map<number, WebGLBuffer>()
    const form = (mode: number) => {
      if (!made.has(mode)) made.set(mode, studio.buffer(build(mode, n)))
      return { buffer: made.get(mode)!, size: 4 }
    }
    const s = { buffer: studio.buffer(Float32Array.from({ length: n * 4 }, Math.random)), size: 4 }
    let wet: Target | null = null
    return (f) => {
      if (wet?.width !== f.width || wet.height !== f.height) {
        if (wet) studio.drop(wet)
        wet = studio.target(f.width, f.height)
      }
      const [a, b] = [pigments[f.from + 1], pigments[f.to + 1]]
      const all = studio.common(f)
      drops({ ...all, a0: a[0], a1: a[1], b0: b[0], b1: b[1], load: n < 60000 ? 1.5 : 1 }, { streams: { a: form(f.from), b: form(f.to), s }, count: n }, wet)
      sheet({ ...all, ink: wet.texture })
    }
  })
}
