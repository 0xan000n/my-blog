import { build } from '@/components/zen/forms'
import { createStudio, HEAD } from '@/components/zen/studio'

/** Seconds a change takes: the old form crumbles, then wind lifts the sand into the new one. */
const LONG = 4.6

/** Where every grain is, shared by the light's view and ours. */
const MOVE = `#version 300 es
precision highp float; precision highp sampler2D;
in vec4 a; in vec4 b; in vec4 s;
uniform vec2 res; uniform vec2 mid; uniform float size; uniform float t; uniform float turn; uniform float x; uniform vec2 look;
#define G 2.1
#define FLOOR -.54
const vec3 L=normalize(vec3(-.58,.74,.62));
vec3 spin(vec3 p,float yaw,float pitch){p.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*p.xz;p.yz=mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch))*p.yz;return p;}
vec3 pose(vec3 p){return spin(p,.30*sin(t*.16)+look.x*.22,.045*sin(t*.12)-look.y*.08);}
// Where a grain comes to rest: most near the middle, a few far out, heaped up like poured sand.
vec3 rest(vec3 p){float far=.10+.62*pow(s.z,2.6),an=s.x*6.2832+p.y*3.;vec2 q=p.xz*.42+far*vec2(cos(an)*1.15,sin(an)*.72);return vec3(q.x,FLOOR+.008+.25*exp(-dot(q,q)*8.5)*(.12+.88*sqrt(s.y)),q.y);}
// Drop from p after 'q' seconds, bounce once and slide to rest.
vec3 drop(vec3 p,float q){
  vec3 e=rest(p);float h=max(p.y-e.y,0.);float land=sqrt(2.*h/G);float air=min(q,land),w=max(q-land,0.);
  float k=.72*air/max(land,1e-3)+.28*(1.-exp(-w*4.));vec3 r=vec3(mix(p.x,e.x,k),p.y-.5*G*air*air,mix(p.z,e.z,k));if(p.y<e.y)r.y=mix(p.y,e.y,clamp(q*2.,0.,1.));
  float v=.30*s.w*sqrt(2.*G*h);r.y+=max(0.,v*w-.5*G*w*w);return r;}
vec4 grain(){
  float T=x*${LONG.toFixed(2)};float big=1.;
  vec3 from=pose(a.xyz),to=pose(b.xyz);
  // It gives way from the left, where the wind is.
  float go=.62*clamp(from.x*.55+.5,0.,1.)+.30*s.x+.10*s.y;
  vec3 p=T>go?drop(from,T-go):from;
  float up=1.60+.62*clamp(to.y+.5,0.,1.)+.52*s.w+.24*sin(atan(to.z,to.x)*2.+to.y*6.);float e=clamp((T-up)/1.35,0.,1.);
  if(e>0.){vec3 h=drop(from,up-go);float k=e*e*(3.-2.*e);p=mix(h,to,vec3(k,pow(k,.86),k));
    float an=(1.-k)*k*8.5;float wide=1.+.60*sin(PI_*k);p.xz=mat2(cos(an),sin(an),-sin(an),cos(an))*p.xz*wide;p+=.05*sin(PI_*k)*sin(vec3(p.y,p.z,p.x)*9.+s.xyz*5.);}
  if(x>=1.){p=to;
    // A few grains are always running out of the form.
    if(s.y>.955){float q=mod(t+s.x*11.,11.)-1.;if(q>0.)p=drop(to,q);big*=smoothstep(2.,1.2,q)*smoothstep(-1.,-.4,q);}}
  return vec4(p,big);}
`.replaceAll('PI_', '3.14159265')

/** The light's view: how near the first grain is (r), and how much sand is in the way (a). */
const veil = `${MOVE}
uniform vec2 box;
void main(){vec4 g=grain();vec3 X=normalize(cross(vec3(0.,1.,0.),L)),Y=cross(L,X);gl_Position=vec4(dot(g.xyz,X)/box.x,dot(g.xyz,Y)/box.y,0.,1.);gl_PointSize=g.w<.05?0.:2.8;depth=-dot(g.xyz,L);}`
  .replace('void main', 'out float depth; void main')
const veilDot = `#version 300 es
precision highp float; in float depth; out vec4 o; void main(){vec2 u=gl_PointCoord*2.-1.;if(dot(u,u)>1.)discard;o=vec4(depth,0.,0.,.38);}`

const vertex = `${MOVE}
uniform sampler2D light; uniform vec2 box; uniform vec3 a0; uniform vec3 a1; uniform vec3 b0; uniform vec3 b1; uniform float coarse;
out vec3 tone; out vec2 lit; out float far;
void main(){vec4 g=grain();vec3 p=g.xyz;
  vec3 X=normalize(cross(vec3(0.,1.,0.),L)),Y=cross(L,X);vec2 u=vec2(dot(p,X)/box.x,dot(p,Y)/box.y)*.5+.5;float d=-dot(p,L);
  float shade=0.;for(int i=0;i<5;i++){vec2 k=vec2(cos(float(i)*2.4+s.x*6.),sin(float(i)*2.4+s.x*6.))*.0016*sqrt(float(i)+.3);shade+=smoothstep(.075,.018,d-textureLod(light,u+k,0.).r);}
  lit=vec2(shade/5.,exp(-.20*textureLod(light,u,4.).a));
  float k=2.3/(2.3-p.z);vec2 q=p.xy*k;
  // Grains thin out behind the names and the text, so both can be read.
  float m=0.;for(int i=0;i<8;i++){float an=(float(i)+turn)*.7853982;vec2 v=(q-.41*vec2(sin(an),cos(an)))/vec2(.112,.047);m=max(m,exp(-pow(dot(v,v),2.)*.55));}
  vec2 c=(mid+q*size)/res*2.-1.;m=max(m,smoothstep(.80,.90,c.y));
  if(mid.x/size>.75)m=max(m,smoothstep(-.32,-.58,c.y)*max(smoothstep(.26,.50,c.x),smoothstep(-.48,-.74,c.x)));else m=max(m,smoothstep(-.40,-.50,q.y)*.9);
  far=m;
  gl_Position=vec4(c,clamp(-p.z*.4,-.98,.98),1.);float w=size*k*(.0033+.0026*pow(s.w,5.))*coarse*g.w*(1.-.45*m);gl_PointSize=w<.7?0.:max(w,1.7);
  vec3 hue=mix(mix(a0,a1,a.w),mix(b0,b1,b.w),smoothstep(.25,.75,x));tone=hue*(.74+.42*s.z);}`
const fragment = `#version 300 es
precision highp float; in vec3 tone; in vec2 lit; in float far; out vec4 o;
void main(){vec2 u=gl_PointCoord*2.-1.;u.y=-u.y;float r=dot(u,u);if(r>1.)discard;vec3 n=vec3(u,sqrt(1.-r));vec3 L=normalize(vec3(-.58,.74,.62));
  float nl=max(dot(n,L),0.);vec3 c=tone*(vec3(1.,.93,.84)*(nl*.75+.38)*(.16+.98*lit.x)+(.09+.10*n.y)*vec3(.9,.95,1.1)*lit.y);
  c+=vec3(1.,.92,.8)*pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),40.)*.16*lit.x;
  c*=1.-.90*far;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`

/** The set: a wall that curves into a floor, one colour, lit from the upper left. */
const room = `${HEAD}
uniform sampler2D light; uniform vec2 box; uniform vec3 wall; uniform float wide;
const vec3 L=normalize(vec3(-.58,.74,.62));
void main(){vec2 p=at();const float F=-.55,W=-.62,R=.55;vec3 q,n;vec3 d=vec3(p,-2.3);
  float k=d.y<0.?F/d.y:9.;vec3 f=vec3(0.,0.,2.3)+d*k;
  if(d.y<0.&&f.z>W+R){q=f;n=vec3(0.,1.,0.);}else{k=(2.3-W)/2.3;q=vec3(0.,0.,2.3)+d*k;n=vec3(0.,0.,1.);
    if(q.y<F+R){vec2 c=vec2(F+R,W+R);vec2 e=vec2(d.y,d.z),g=vec2(0.,2.3)-c;float A=dot(e,e),B=dot(e,g),D=B*B-A*(dot(g,g)-R*R);k=(-B+sqrt(max(D,0.)))/A;q=vec3(0.,0.,2.3)+d*k;n=vec3(0.,(c-q.yz)/R);}}
  vec3 X=normalize(cross(vec3(0.,1.,0.),L)),Y=cross(L,X);vec2 u=vec2(dot(q,X)/box.x,dot(q,Y)/box.y)*.5+.5;
  float shade=1.;if(all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))){float s0=soft(light,u,3.).a,s1=soft(light,u,5.).a;shade=exp(-.30*s0-.42*s1);}
  // The dish the portrait sits in throws a shadow too.
  vec3 to=q+L*(-q.z/L.z);shade*=mix(.28,1.,smoothstep(.155,.245,length(to.xy)));
  float fall=exp(-dot(q-vec3(-.50,.55,-.5),q-vec3(-.50,.55,-.5))*.62);float nl=max(dot(n,L),0.);
  float fine=1.+.05*(fbm(q.xy*vec2(9.,9.)+q.z*7.)-.5)+.05*(noise(gl_FragCoord.xy*.7)-.5);
  vec3 c=wall*fine*(vec3(1.,.93,.85)*nl*1.42*(.16+.92*fall)*shade+.085*vec3(.9,.95,1.1)*(.6+.4*shade));
  c*=1.-.62*smoothstep(.25,1.,gl_FragCoord.y/res.y*2.-1.);c=film(c);
  float ed=wide>.5?max(smoothstep(-.42,-.58,p.y)*smoothstep(.36,.5,abs(gl_FragCoord.x/res.x*2.-1.)),0.):smoothstep(-.44,-.56,p.y);c=hold(c,.115,max(ed,smoothstep(.80,.92,gl_FragCoord.y/res.y*2.-1.)));c=hold(c,.150,names(p,.41,vec2(.12,.055)));
  o=print(c,vec3(.098,.058,.045));}`

/** A shallow dish pressed from the same clay, with the portrait inside it. */
const dish = `${HEAD}
uniform vec3 wall;
void main(){vec2 p=at();float r=length(p);const float R=.195;float px=1.5/size;float cover=smoothstep(R+px,R-px,r);if(cover<=0.)discard;
  vec3 L=normalize(vec3(-.58,.74,.62));vec2 dir=p/max(r,1e-4);float rim=smoothstep(R-.017,R-.010,r);float lip=(r-(R-.0055))/.0060;
  vec3 n=normalize(mix(vec3(-dir*r*1.7,1.),vec3(dir*lip*1.1,1.),rim));float nl=max(dot(n,L),0.);
  float inner=mix(smoothstep(-.012,.085,(R-.013)-length(p-vec2(.030,-.038)*1.)),1.,rim);float ao=mix(smoothstep(0.,.05,R-.012-r)*.4+.6,1.,rim);
  vec3 c=wall*(vec3(1.,.93,.85)*nl*1.15*mix(.22,1.,inner)+.09)*ao;c*=1.+.05*(noise(gl_FragCoord.xy*.7)-.5);
  const vec2 C=vec2(.520,.50);const float K=.50;vec2 me=self(p,K,C,0.);float in_=smoothstep(R-.0125,R-.0125-2.*px,r);
  float cast_=self(p-vec2(.013,-.016),K,C,4.).y;c*=1.-.55*cast_*(1.-rim);
  vec3 dark=wall*.10,light=mix(wall*2.2,vec3(1.,.90,.80),.72);float l=me.x;vec3 body=mix(dark,light,pow(l,1.75))*.92;c=mix(c,body,me.y*in_);
  c=film(c);o=vec4(pow(c,vec3(1./2.2))+(hash(gl_FragCoord.xy+fract(t)*60.)-.5)*.018,1.)*1.;o.a=cover;}`

type RGB = [number, number, number]
/** The set, then two tones of sand close to it. Starts with rest. */
const clays: [RGB, RGB, RGB][] = [
  [[0.3, 0.125, 0.066], [0.6, 0.25, 0.125], [0.86, 0.46, 0.27]],
  [[0.4, 0.15, 0.032], [0.7, 0.23, 0.05], [1, 0.58, 0.16]],
  [[0.29, 0.072, 0.04], [0.56, 0.145, 0.07], [0.92, 0.42, 0.22]],
  [[0.105, 0.145, 0.066], [0.3, 0.17, 0.075], [0.45, 0.6, 0.2]],
  [[0.062, 0.1, 0.19], [0.17, 0.27, 0.48], [0.55, 0.7, 0.92]],
  [[0.16, 0.075, 0.19], [0.34, 0.15, 0.42], [0.86, 0.46, 0.76]],
  [[0.2, 0.13, 0.075], [0.4, 0.25, 0.13], [0.95, 0.78, 0.52]],
  [[0.34, 0.1, 0.12], [0.62, 0.15, 0.2], [1, 0.62, 0.6]],
  [[0.26, 0.036, 0.042], [0.95, 0.5, 0.16], [0.72, 0.075, 0.1]],
]

/** Sand can't hold a hairline, so it spreads a little and fills in the walls of the temple. */
function heap(mode: number, n: number) {
  const out = build(mode, n)
  const off = (k: number) => (Math.random() - 0.5) * k
  for (let i = 0; i < out.length; i += 4) {
    const stray = Math.hypot(out[i], out[i + 1], out[i + 2]) / 0.345
    const pull = mode < 0 && stray > 1 && Math.random() < 0.8 ? 1 / stray : 1
    const wide = mode === 1 && Math.random() < 0.5 ? 0.024 : 0.006
    out[i] = out[i] * pull + off(mode === 1 && Math.abs(out[i]) < Math.abs(out[i + 2]) ? wide : 0.006)
    out[i + 1] = out[i + 1] * pull + off(wide)
    out[i + 2] = out[i + 2] * pull + off(mode === 1 && Math.abs(out[i]) > Math.abs(out[i + 2]) ? wide : 0.006)
  }
  return out
}

export function createGrains(canvas: HTMLCanvasElement, wheel: HTMLElement, turn: { current: number }, still: boolean) {
  const n = innerWidth < 760 ? 64000 : 170000
  return createStudio(canvas, wheel, turn, still, LONG, (studio) => {
    const { gl } = studio
    const light = studio.target(1024, 1024)
    const cast = studio.swarm(veil, veilDot, 'points', () => {
      // Red keeps the nearest grain, alpha adds them all up.
      gl.clearColor(9, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.BLEND)
      gl.blendEquationSeparate(gl.MIN, gl.FUNC_ADD)
      gl.blendFunc(gl.ONE, gl.ONE)
    })
    const back = studio.pass(room)
    const sand = studio.swarm(vertex, fragment, 'points', () => {
      gl.blendEquation(gl.FUNC_ADD)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LEQUAL)
    })
    const front = studio.pass(dish)
    const made = new Map<number, WebGLBuffer>()
    const form = (mode: number) => {
      if (!made.has(mode)) made.set(mode, studio.buffer(heap(mode, n)))
      return { buffer: made.get(mode)!, size: 4 }
    }
    const s = { buffer: studio.buffer(Float32Array.from({ length: n * 4 }, Math.random)), size: 4 }
    return (f) => {
      const [a, b] = [clays[f.from + 1], clays[f.to + 1]]
      const e = Math.min(1, Math.max(0, f.x * 1.6 - 0.35))
      const k = e * e * (3 - 2 * e)
      const wall = a[0].map((v, i) => v + (b[0][i] - v) * k)
      const all = { ...studio.common(f), box: [1.75, 1.35], wall }
      const shape = { streams: { a: form(f.from), b: form(f.to), s }, count: n }
      cast(all, shape, light)
      const lit = { ...all, light: light.texture }
      back({ ...lit, wide: f.width > f.size * 1.5 ? 1 : 0 })
      sand({ ...lit, a0: a[1], a1: a[2], b0: b[1], b1: b[2], coarse: n < 99999 ? 1.3 : 1 }, shape)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      front(all)
      gl.disable(gl.BLEND)
    }
  })
}
