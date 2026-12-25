import { createStudio, HEAD } from '@/components/zen/studio'

/** A tile of moving sea: 36 waves whose lengths all fit the tile, so it repeats without a seam. */
const swell = `${HEAD}
uniform float seed; uniform float span; uniform float low; uniform float wind;
void main(){vec2 u=gl_FragCoord.xy/res;float h=0.;vec2 g=vec2(0.);float crest=0.;
  for(int i=0;i<36;i++){float k=float(i);float a=wind+(hash(vec2(k,seed))-.5)*(hash(vec2(k,seed+4.))<.72?1.5:3.6);float m=low*pow(1.115,k)*(.86+.28*hash(vec2(k,seed+1.)));vec2 n=floor(m*vec2(sin(a),cos(a))+.5);float len=max(length(n),1.);
    float kk=2.*PI*len/span;float w=sqrt(9.81*kk);float am=.62/pow(len,1.42)*(.4+1.1*hash(vec2(k,seed+2.)));float ph=2.*PI*dot(n,u)-w*t*.62+6.283*hash(vec2(k,seed+3.));
    // Sharper crests than troughs, as real waves have.
    float s=sin(ph),c=cos(ph);float e=exp(s-1.);h+=am*(e*1.9-.86);g+=am*1.9*e*c*kk*n/len;}
  o=vec4(h,g,1.);}`

const scene = `${HEAD}
uniform sampler2D big; uniform sampler2D small_; uniform float e; uniform vec4 sunA; uniform float sea; uniform float hz;
float ss(float a,float b,float v){return smoothstep(a,b,v);}
struct Sky{vec3 low,mid,top,sun,water;float glow,cloud,disc,haze;};
// How far each hour is stopped down, so white names read on it without help.
float stop(float k){return k<-.5?.40:k<.5?.27:k<1.5?.36:k<2.5?.32:k<3.5?.95:k<4.5?.42:k<5.5?.25:k<6.5?.95:.33;}
Sky sky(float k){
  if(k<-.5)return Sky(vec3(.30,.33,.36),vec3(.165,.190,.215),vec3(.060,.075,.095),vec3(.80,.86,.92)*.55,vec3(.012,.020,.026),.9,.35,0.,.9);
  if(k<.5)return Sky(vec3(.92,.40,.13),vec3(.34,.165,.150),vec3(.050,.066,.135),vec3(1.,.56,.22)*2.6,vec3(.012,.020,.032),1.5,.75,1.,.55);
  if(k<1.5)return Sky(vec3(.29,.37,.42),vec3(.105,.165,.215),vec3(.030,.060,.098),vec3(1.,.93,.80)*1.5,vec3(.006,.036,.046),1.1,1.5,0.,.45);
  if(k<2.5)return Sky(vec3(.46,.55,.36),vec3(.130,.255,.205),vec3(.022,.080,.078),vec3(1.,.95,.62)*1.35,vec3(.005,.070,.050),1.,.55,0.,.6);
  if(k<3.5)return Sky(vec3(.095,.155,.27),vec3(.040,.074,.160),vec3(.012,.024,.066),vec3(.50,.66,1.)*.5,vec3(.004,.010,.026),.5,1.7,0.,.9);
  if(k<4.5)return Sky(vec3(.62,.24,.42),vec3(.205,.085,.265),vec3(.034,.022,.098),vec3(1.,.50,.60)*1.5,vec3(.012,.008,.034),1.3,.7,0.,.6);
  if(k<5.5)return Sky(vec3(.92,.42,.15),vec3(.40,.190,.095),vec3(.105,.060,.050),vec3(1.,.68,.30)*2.2,vec3(.024,.017,.012),2.1,.45,1.,1.);
  if(k<6.5)return Sky(vec3(.052,.074,.122),vec3(.020,.032,.070),vec3(.006,.010,.030),vec3(.80,.88,1.)*.95,vec3(.002,.005,.013),.45,.25,1.,.35);
  return Sky(vec3(.86,.26,.20),vec3(.36,.105,.195),vec3(.066,.034,.110),vec3(1.,.42,.26)*2.4,vec3(.022,.009,.022),1.6,.9,1.,.6);}
Sky blend(Sky a,Sky b,float k){return Sky(mix(a.low,b.low,k),mix(a.mid,b.mid,k),mix(a.top,b.top,k),mix(a.sun,b.sun,k),mix(a.water,b.water,k),mix(a.glow,b.glow,k),mix(a.cloud,b.cloud,k),mix(a.disc,b.disc,k),mix(a.haze,b.haze,k));}
vec3 air(Sky s,vec3 d,vec3 sun){float y=max(d.y,0.);vec3 c=mix(s.low,s.mid,1.-exp(-y*7.5));c=mix(c,s.top,1.-exp(-y*2.1));float m=max(dot(d,sun),0.);
  c+=s.sun*s.glow*(.085*pow(m,7.)+.13*pow(m,42.)+.22*pow(m,420.));return c;}
float cirrus(vec3 d){vec2 q=d.xz/(d.y+.085);q=q*vec2(.55,1.25)+vec2(t*.006,0.);float a=fbm(q+1.6*vec2(fbm3(q*.7+3.),fbm3(q*.7+9.)));return ss(.46,.86,a)*ss(.0,.09,d.y);}
void main(){vec2 p=at();vec2 pp=p;p+=look*vec2(.010,.004);float now=e;Sky s=blend(sky(from),sky(to),now);vec3 sun=sunA.xyz;
  vec3 d=normalize(vec3(p.x,p.y-hz,1.28));vec3 c;float night=mix(from>5.5&&from<6.5?1.:0.,to>5.5&&to<6.5?1.:0.,now);float rain=mix(from>2.5&&from<3.5?1.:0.,to>2.5&&to<3.5?1.:0.,now);float rings=mix(from>3.5&&from<4.5?1.:0.,to>3.5&&to<4.5?1.:0.,now);
  if(d.y>=0.){c=air(s,d,sun);float cl=cirrus(d);float m=max(dot(d,sun),0.);c=mix(c,mix(s.top*.75+s.mid*.35,s.low*.65+s.sun*(.05+.34*pow(m,10.)),ss(.95,.15,cl)*.75),cl*min(s.cloud*.52,.85));
    float ang=length(d.xy/d.z-sun.xy/sun.z);float R=mix(.030,.023,night);float disc=ss(R+.0014,R-.0006,ang)*s.disc*ss(0.,.003,d.y);vec3 face=s.sun*mix(1.9,1.25,night);if(night>.5)face*=.62+.55*fbm((d.xy-sun.xy)*95.+3.);c=mix(c,face,disc*(1.-cl*.5*s.cloud*.5));
    if(night>.01){vec2 g=p*62.;vec2 id=floor(g);float h=hash(id);vec2 f=fract(g)-.5-(vec2(hash(id+3.),hash(id+7.))-.5)*.7;float mag=pow(hash(id+11.),5.);float tw=.75+.25*sin(t*(1.+3.*h)+h*40.);c+=night*step(.80,h)*exp(-dot(f,f)*(330.-180.*mag))*(.16+1.5*mag)*tw*ss(.02,.22,d.y)*vec3(.86,.93,1.);
      vec2 b=mat2(.80,.60,-.60,.80)*(p-vec2(-.35,.30));float way=exp(-b.y*b.y*26.)*(.35+fbm(b*vec2(3.,6.)+5.));c+=night*vec3(.040,.047,.070)*way*ss(.02,.3,d.y);}
    c=mix(c,s.low*.92,exp(-d.y*mix(70.,18.,s.haze))*.8*s.haze);
  }else{
    // Walk down to the water, then settle on the surface.
    const float eye=2.35;float far=eye/-d.y;float u=min(far,900.);vec3 q;float lod;for(int i=0;i<6;i++){q=d*u;lod=log2(1.+u*.030);float h=(textureLod(big,q.xz/61.,lod).r*1.15+textureLod(small_,q.xz/9.7,lod+1.5).r*.16)*sea;h*=ss(150.,14.,u);u=mix(u,min((eye-h)/-d.y,900.),.8);}q=d*u;
    float px=u/(size*1.28);float lb=log2(1.+px/max(-d.y,.02)*512./61.*.55),ls=log2(1.+px/max(-d.y,.02)*512./9.7*.55);vec3 a=textureLod(big,q.xz/61.,lb).rgb,b=textureLod(small_,q.xz/9.7,ls).rgb,b2=textureLod(small_,q.zx/4.1+.37,ls+1.24).rgb;
    float fade=1./(1.+u*u*.00006);vec2 g=(a.gb*1.15+b.gb*.17+b2.bg*.075)*sea*fade;
    // The podcaster's voice crosses the water in circles; rain leaves small ones.
    if(rings>.01){vec2 w=q.xz-vec2(0.,8.5);float r=length(w);float w1=sin(r*2.6-t*2.1)*exp(-r*.030)*ss(.3,2.5,r);g+=rings*w/(r+.01)*w1*.115*ss(140.,20.,u);}
    if(rain>.01){for(int i=0;i<3;i++){float k=float(i);vec2 gd=q.xz*(1.1+k*.45)+k*13.;vec2 id=floor(gd);float h=hash(id+k*7.);float life=fract(t*(.55+.4*h)+h*9.);vec2 f=fract(gd)-.5-(vec2(hash(id+2.),hash(id+5.))-.5)*.45;float r=length(f);g+=rain*f/(r+.01)*sin((r-life*.42)*62.)*exp(-pow((r-life*.42)*16.,2.))*(1.-life)*.42*ss(34.,8.,u);}}
    vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 v=-d;float nv=max(dot(n,v),.0);float rough=clamp(.045+.0030*u*sea,.04,.30)*(.55+.75*sea);
    float F=.02+.98*pow(1.-nv,5.);F=min(F,mix(1.,.62,ss(4.,160.,u)*min(sea,1.)));vec3 r=reflect(d,n);r.y=abs(r.y)+.02+rough*.14;r=normalize(r);vec3 ref=air(s,r,sun);
    vec3 deep=s.water*(1.+1.4*max(a.r,0.)*sea)+s.water*2.6*pow(max(dot(d,sun),0.),3.)*max(a.r,0.)*sea;c=mix(deep,ref,F);
    // Sun on the water: a soft sheen that breaks into sparks up close.
    vec3 hv=normalize(sun+v);float nh=max(dot(n,hv),0.);float al=rough*rough*1.6+.0009;float D=al/(PI*pow(nh*nh*(al-1.)+1.,2.));float path=min(D*.030,mix(2.8,1.3,night))*(F*.9+.08);path*=ss(3.5,22.,u);float az=abs(d.x-sun.x/max(sun.z,.2)*d.z);path*=1.;c+=s.sun*path*mix(1.,.6,s.haze)*ss(-.02,.04,sun.y+.03);
    float spark=pow(noise(q.xz*6.5+t*vec2(.9,.6)),7.)*pow(noise(q.xz*3.1-t*.5),2.)*9.;c+=s.sun*spark*ss(.55,.0,az*(1.+u*.01))*exp(-u*.020)*ss(4.5,12.,u)*.55*(1.-rain)*min(sea+.15,1.)*s.disc;
    // Whitecaps, only when the sea is up.
    float foam=ss(1.35,2.15,a.r*sea+.55*b.r*sea)*ss(.42,.72,fbm3(q.xz*1.4+t*.1))*ss(240.,30.,u);c=mix(c,s.low*.95+s.mid*.4,foam*.62);
    c=mix(c,s.low*.90,(1.-exp(-u*.0030*(.35+s.haze)))*.92);
  }
  float fl=abs(p.y-hz);c=mix(c,s.low*.86,exp(-fl*mix(420.,60.,s.haze))*.34);
  if(rain>.01){float v=0.;for(int i=0;i<3;i++){float k=float(i);vec2 q=pp*vec2(120.+k*70.,4.2+k*1.6);q.x+=pp.y*9.;q.y+=t*(7.5+k*2.6);float cx=floor(q.x);q.y+=hash(vec2(cx,k))*17.;vec2 f=fract(q);v+=step(.86,hash(vec2(cx,floor(q.y))+k*9.))*ss(.5,.35,abs(f.x-.5)*1.5)*ss(0.,.45,f.y)*ss(1.,.55,f.y)*(1.-k*.25);}c+=rain*s.low*v*.34;}
  c*=mix(stop(from),stop(to),now);
  // He stands in the same light, at his own horizon, and dissolves into the sea.
  const vec2 C=vec2(.535,.5254);const float K=.60;vec2 off=pp-vec2(0.,hz)-look*.003;vec2 me=self(off,K,C,0.);float low_=ss(-.305,-.115,off.y+.020*(fbm3(off*vec2(7.,16.)+t*vec2(.05,.12))-.5));low_*=ss(.285,.215,abs(off.x-.004)+max(-off.y-.10,0.)*.55);
  vec2 to_=normalize(vec2(sun.x,max(sun.y,.05)+.12));vec2 rg=vec2(self(off+vec2(.004,0.),K,C,3.).y-self(off-vec2(.004,0.),K,C,3.).y,self(off+vec2(0.,.004),K,C,3.).y-self(off-vec2(0.,.004),K,C,3.).y);float rim=clamp(dot(-rg,to_),0.,1.);
  vec3 amb=s.low*.34+s.mid*.66;float lum=max(max(amb.r,amb.g),amb.b);vec3 tint=mix(vec3(1.),amb/lum,.50);vec3 body=me.x*me.x*tint*mix(.50,.74,ss(.02,.42,lum))+s.sun*rim*(.07+.26*me.x)*mix(1.,.45,s.haze);c=mix(c,body,me.y*low_);
  float out_=1.-me.y*low_;c*=1.-.42*ss(.45,1.35,length(pp*vec2(.72,1.)));c*=mix(1.,.55,out_*ss(.40,.60,pp.y));c=film(c*1.06);c=mix(vec3(dot(c,vec3(.21,.72,.07))),c,mix(1.,.55,s.haze*step(to,-.5)));
  c=hold(c,.145,out_*names(pp,.41,vec2(.100,.046)));c=hold(c,.170,out_*max(ss(.40,.55,pp.y),max(ss(-.30,-.40,pp.y)*ss(.28,.42,abs(pp.x)),ss(-.48,-.56,pp.y))));if(mid.x/size<.75)c=hold(c*mix(1.,.6,out_*ss(-.40,-.60,pp.y)),.11,ss(-.46,-.53,pp.y));
  o=print(c);}`

/** Sun or moon: how far across, how high; then how rough the sea is. Starts with rest. */
const hours: [number, number, number][] = [
  [-0.25, 0.5, 0.34],
  [-0.5, 0.038, 0.5],
  [0.42, 0.42, 1.25],
  [-0.35, 0.36, 0.42],
  [0.1, 0.5, 0.3],
  [0.46, 0.1, 0.16],
  [-0.4, 0.105, 0.38],
  [0.5, 0.265, 0.085],
  [0.47, 0.03, 0.42],
]

export function createWater(canvas: HTMLCanvasElement, wheel: HTMLElement, turn: { current: number }, still: boolean) {
  return createStudio(canvas, wheel, turn, still, 2.8, (studio) => {
    const wave = studio.pass(swell)
    const big = studio.target(512, 512, true)
    const small = studio.target(512, 512, true)
    const draw = studio.pass(scene)
    return (f) => {
      const e = f.x * f.x * (3 - 2 * f.x)
      const [a, b] = [hours[f.from + 1], hours[f.to + 1]]
      const [ax, ay, sea] = a.map((v, i) => v + (b[i] - v) * e)
      // On a phone, bring the sun in to the gap beside his shoulder.
      const narrow = f.width < f.size * 1.4
      const [x, y] = narrow ? [ax * 0.56, 0.13 + ay * 0.12] : [ax, ay]
      const m = Math.hypot(x, y, 1)
      const all = studio.common(f)
      const res = [512, 512]
      wave({ ...all, res, seed: 1, span: 61, low: 1.6, wind: 0.5 }, big)
      wave({ ...all, res, seed: 9, span: 9.7, low: 1.6, wind: 0.2 }, small)
      draw({ ...all, big: big.texture, small_: small.texture, e, sunA: [x / m, y / m, 1 / m, 0], sea, hz: -0.02 })
    }
  })
}
