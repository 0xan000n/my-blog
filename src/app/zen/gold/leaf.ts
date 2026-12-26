import { createStudio, HEAD } from '@/components/zen/studio'
import { draw } from './lines'

const vertex = `#version 300 es
precision highp float;
// Two neighbouring points of a strand, in the old drawing and the new one, and the strand's own numbers.
in vec4 a0; in vec4 a1; in vec4 b0; in vec4 b1; in vec4 s; in vec2 v;
uniform vec2 res; uniform vec2 mid; uniform float size; uniform float t; uniform float turn; uniform float x; uniform vec2 look; uniform float fine;
out vec4 shine; out float across; out float wide;
vec3 pose(vec3 p){float yaw=.26*sin(t*.17)+look.x*.24,pitch=.05*sin(t*.13)-look.y*.10;p.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*p.xz;p.yz=mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch))*p.yz;return p;}
// The bend travels along the strand, so it whips over like thread pulled from one end.
float when(float u){float e=clamp(x*1.95-.55*s.y-.40*u,0.,1.);return e*e*e*(e*(e*6.-15.)+10.);}
vec3 place(vec4 a,vec4 b,float u){float e=when(u);vec3 p=mix(a.xyz,b.xyz,e);float air=4.*e*(1.-e);
  p+=air*vec3(.12*sin(u*5.+s.y*9.+t*.5),.10*sin(u*4.-s.y*7.+1.),.34*sin(s.y*12.+u*2.5));
  p+=.0016*sin(vec3(u*9.+t*.9,u*8.-t*.8,u*7.+t)+s.x*40.);return pose(p);}
void main(){float du=s.w;vec3 p=place(a0,b0,s.z),q=place(a1,b1,s.z+du);
  float kp=2.3/(2.3-p.z),kq=2.3/(2.3-q.z);vec2 A=mid+p.xy*kp*size,B=mid+q.xy*kq*size;vec2 d=B-A;float len=max(length(d),1e-4);d/=len;vec2 side=vec2(-d.y,d.x);
  float k=v.x<.5?kp:kq;vec3 at=v.x<.5?p:q;float u=s.z+du*v.x;float e=when(u);float tone=mix(a0.w,b0.w,e);
  float w=size*k*(.00105+.00115*tone)*fine;float thin=min(w/1.15,1.);w=max(w,1.15);float blur=size*.010*pow(abs(at.z),2.)*1.0;float half_=w*.5+blur+1.;
  vec2 P=(v.x<.5?A:B)+side*(v.y-.5)*2.*half_;gl_Position=vec4(P/res*2.-1.,0.,1.);across=(v.y-.5)*2.*half_;wide=w*.5+blur;
  // Gold wire: it lights up where it lies across the light, and the light keeps moving.
  vec3 T=normalize(q-p+1e-6);vec3 L=normalize(vec3(.75*sin(t*.23)+look.x*.9,.65+.25*sin(t*.19)+look.y*.5,.75));vec3 H=normalize(L+vec3(0.,0.,1.));float th=dot(T,H),tl=dot(T,L);
  float gleam=pow(sqrt(max(1.-th*th,0.)),26.),body=sqrt(max(1.-tl*tl,0.));
  float run=fract(u*.5+s.x-t*.075);float spark=pow(max(1.-run*7.,0.),3.)*step(.62,s.y*7.-floor(s.y*7.));
  float air=4.*e*(1.-e);float open=step(s.z,1.-du*.5);float g=(.10+.30*tone)*(.35+.65*body)+gleam*(.18+.70*tone)+spark*1.25+air*.10;
  g*=open;g*=mix(.42,1.25,smoothstep(-.75,.45,at.z));g*=thin*w*.5/(w*.5+blur*1.35);
  vec2 c=(at.xy)*k;float m=0.;for(int i=0;i<8;i++){float an=(float(i)+turn)*.7853982;vec2 z=(c-.41*vec2(sin(an),cos(an)))/vec2(.118,.050);m=max(m,exp(-pow(dot(z,z),1.8)*.6));}
  vec2 n=gl_Position.xy;m=max(m*.94,.93*smoothstep(.78,.88,n.y));if(mid.x/size>.75)m=max(m,.90*smoothstep(-.34,-.60,n.y)*smoothstep(.32,.48,abs(n.x)));else m=max(m,.88*smoothstep(-.42,-.52,c.y));
  shine=vec4(mix(vec3(.80,.36,.085),mix(vec3(1.,.66,.24),vec3(1.,.90,.66),clamp(gleam*.9+spark,0.,1.)),clamp(g*1.5,0.,1.)),g*(1.-m));}`
const thread = `#version 300 es
precision highp float; in vec4 shine; in float across; in float wide; out vec4 o;
void main(){float k=smoothstep(wide+.7,wide-.7,abs(across));o=vec4(shine.rgb*shine.a*k,1.);}`

/** Lacquer behind, then the gold with its glow, then the portrait in a gilt ring. */
const panel = `${HEAD}
uniform sampler2D gold; uniform vec3 hue;
void main(){vec2 p=at();vec2 uv=gl_FragCoord.xy/res;float r=length(p*vec2(.78,1.));
  // Deep lacquer: colour that glows from under a clear, slightly uneven surface.
  float cloud=fbm(p*1.15+vec2(t*.010,3.));vec3 c=hue*(.16+1.05*exp(-r*r*2.1))*(.72+.56*cloud);
  vec2 g=p-vec2(-.55+look.x*.10,.62+look.y*.06);c+=(hue*.55+.006)*exp(-dot(g,g)*2.4)*.55;
  float dust=pow(hash(floor(p*230.)),260.)*step(.30,hash(floor(p*230.)+7.));c+=vec3(1.,.70,.30)*dust*.20*(.5+.5*sin(t*.8+hash(floor(p*230.)+3.)*40.));
  vec3 lines=textureLod(gold,uv,0.).rgb;vec3 glow=soft(gold,uv,3.).rgb*.22+soft(gold,uv,5.).rgb*.30+soft(gold,uv,7.).rgb*.30;
  // Lines press a faint shadow into the lacquer.
  c*=1.-.45*clamp(textureLod(gold,uv+vec2(-2.,3.)/res,1.).r*1.3,0.,1.);
  float q=names(p,.41,vec2(.13,.060));lines*=1.35/(1.+.55*max(lines.r,lines.g));c+=lines+glow*.62*(1.-.8*q);
  float d=length(p);const float R=.195;float px=1.4/size;
  if(d<R+.012){float in_=smoothstep(R+px,R-px,d);vec2 me=self(p,.50,vec2(.520,.50),0.);
    vec3 inside=hue*(.55+.9*exp(-dot(p-vec2(-.06,.07),p-vec2(-.06,.07))*26.))+.006;inside*=smoothstep(0.,.045,R-d)*.55+.45;
    float l=pow(me.x,1.9);vec3 him=l*mix(vec3(.90,.88,.86),vec3(1.,.90,.76),.75)*.86+hue*.10*(1.-l);inside=mix(inside,him,me.y);c=mix(c,inside,in_);
    float an=atan(p.y,p.x);float ring=smoothstep(.0030+px,.0030-px,abs(d-R-.0005));float lit=.35+.9*pow(.5+.5*cos(an-2.1-.5*sin(t*.23)),3.)+.35*pow(.5+.5*cos(an+1.0),8.);c=mix(c,vec3(1.,.66,.26)*lit,ring);}
  c*=1.-.35*smoothstep(.55,1.5,length(p*vec2(.72,1.)));c=film(c*1.05);c=hold(c,.150,q*smoothstep(.2,.24,d));
  o=print(c,vec3(.030,.026,.030));}`

type RGB = [number, number, number]
/** The colour of the lacquer, starting with rest. */
const lacquer: RGB[] = [
  [0.02, 0.019, 0.022],
  [0.105, 0.02, 0.01],
  [0.012, 0.04, 0.066],
  [0.008, 0.052, 0.032],
  [0.012, 0.024, 0.1],
  [0.056, 0.013, 0.082],
  [0.07, 0.032, 0.012],
  [0.004, 0.05, 0.062],
  [0.105, 0.007, 0.022],
]

export function createLeaf(canvas: HTMLCanvasElement, wheel: HTMLElement, turn: { current: number }, still: boolean) {
  const small = innerWidth < 760
  const strands = 520
  const m = small ? 72 : 150
  return createStudio(canvas, wheel, turn, still, 3.6, (studio) => {
    const { gl } = studio
    const wire = studio.swarm(vertex, thread, 'strip', () => {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
    })
    const surface = studio.pass(panel)
    const made = new Map<number, WebGLBuffer>()
    const form = (mode: number) => {
      if (!made.has(mode)) made.set(mode, studio.buffer(draw(mode, strands, m)))
      return made.get(mode)!
    }
    // For each segment: a random number, the strand's place in line, how far along it is, and
    // the step to the next point. The last segment of a strand has no length, so none are joined.
    const own = new Float32Array(strands * m * 4)
    for (let i = 0; i < strands; i++) {
      const r = Math.random()
      for (let j = 0; j < m; j++) own.set([r, i / strands, j / (m - 1), 1 / (m - 1)], (i * m + j) * 4)
    }
    const s = { buffer: studio.buffer(own), size: 4, each: true }
    const corners = { buffer: studio.buffer(new Float32Array([0, 0, 0, 1, 1, 0, 1, 1])), size: 2 }
    let shine: ReturnType<typeof studio.target> | null = null
    return (f) => {
      if (shine?.width !== f.width || shine.height !== f.height) {
        if (shine) studio.drop(shine)
        shine = studio.target(f.width, f.height)
      }
      const all = studio.common(f)
      const k = f.x * f.x * (3 - 2 * f.x)
      const hue = lacquer[f.from + 1].map((v, i) => v + (lacquer[f.to + 1][i] - v) * k)
      const pair = (buffer: WebGLBuffer, skip: number) => ({ buffer, size: 4, skip, each: true })
      const [a, b] = [form(f.from), form(f.to)]
      wire(
        { ...all, fine: small ? 1.35 : 1 },
        { streams: { a0: pair(a, 0), a1: pair(a, 1), b0: pair(b, 0), b1: pair(b, 1), s, v: corners }, count: 4, instances: strands * m - 1 },
        shine,
      )
      surface({ ...all, gold: shine.texture, hue })
    }
  })
}
