import { createPass, createStage, NOISE } from '@/components/zen/gl'

/** Eight elements, one light and one grade, so they read as a single body of work. */
const fragment = `
precision highp float;
uniform vec2 res; uniform vec2 mid; uniform float size; uniform float t; uniform float from; uniform float to; uniform float mixv;
${NOISE}
float ridge(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*(1.-abs(2.*noise(p)-1.));p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}

// Rest: a dark room and an even halo, before anything has taken a shape.
vec3 rest(vec2 p){float r=length(p),e=max(r-.20,0.);float n=fbm(p*1.6+vec2(t*.014,-t*.02));
  return vec3(.007,.007,.010)+vec3(1.,.84,.66)*exp(-e*34.)*.34+vec3(.62,.34,.19)*exp(-e*6.)*.19*(.5+n)+vec3(.10,.07,.09)*exp(-e*1.7)*.24*n;}

// Ego, "the one who says I": an eclipse, light known only by what stands in front of it.
vec3 ego(vec2 p){float r=length(p),e=max(r-.20,0.);vec2 u=p/max(r,.001);
  float ray=fbm(u*2.6+vec2(t*.02,-t*.014)); float fine=fbm(u*13.+r*1.1+t*.015);
  float len=mix(3.,17.,smoothstep(.28,.72,ray)); float k=exp(-e*len)*(.45+.8*fine)*smoothstep(.0,.55,ray+.25);
  return vec3(.008,.007,.010)+vec3(1.,.80,.60)*k*.50+vec3(1.,.93,.86)*exp(-e*46.)*1.3+vec3(.40,.13,.05)*exp(-e*4.2)*.16;}

vec3 fire(vec2 p){vec2 q=vec2(p.x*2.3,p.y*1.25-t*.34); vec2 w=vec2(fbm(q*1.2+t*.08),fbm(q*1.2+5.2)); float n=ridge(q*.9+w*1.5);
  float side=.16*abs(p.x); float h=clamp((n-.50)*2.5-(max(p.y,-.42)+.42)*.95+side,0.,1.6);
  vec3 c=vec3(1.,.21,.025)*pow(h,1.6)*.62+vec3(1.,.62,.20)*pow(max(h-.42,0.),2.)*1.1+vec3(.030,.006,.004);
  for(int i=0;i<2;i++){float k=float(i);vec2 g=vec2(p.x*11.+sin(p.y*5.+t*.7+k*3.)*.7,p.y*7.-t*(.95+k*.5))+k*17.;vec2 f=fract(g)-.5;float s=hash(floor(g));
    c+=step(.955,s)*vec3(1.,.42,.10)*exp(-dot(f,f)*210.)*smoothstep(.62,-.4,p.y)*1.7;}
  return c;}

// Earth: dunes behind dunes under a low sun, each hiding its own shadow.
float crest(float x,float k){float v=0.,a=.62;for(int i=0;i<3;i++){float n=noise(vec2(x,k));v+=a*(1.-sqrt(pow(2.*n-1.,2.)+.0008));x=x*2.03+4.7;a*=.30;}return v;}
vec3 earth(vec2 p){
  vec3 c=mix(vec3(.46,.20,.085),vec3(.060,.048,.070),smoothstep(-.02,.62,p.y))+vec3(1.,.52,.22)*exp(-length((p-vec2(-.95,.12))*vec2(.9,1.6))*2.8)*.55;
  for(int i=0;i<7;i++){float k=float(i),z=k/6.;float f=mix(2.6,.72,z),amp=mix(.055,.30,z),base=mix(.055,-.74,pow(z,1.12));float x=p.x*f+k*13.7+t*.0016*(1.+k);
    float y=base+amp*crest(x,k*3.1);if(p.y<y){float v=(y-p.y)/amp;float u=x-v*.34-.10*noise(vec2(v*2.6,k*7.));
      float slope=(crest(u+.012,k*3.1)-crest(u-.012,k*3.1))/.024;float lit=smoothstep(-.10,.16,slope);
      float rip=.5+.5*sin((v*1.1+u*.8+.35*noise(vec2(u*3.,v*3.)))*mix(150.,74.,z));lit*=.86+.14*rip*z;lit*=.72+.42*smoothstep(1.7,0.,v);
      vec3 g=mix(vec3(.034,.019,.026),vec3(.66,.285,.105)*.72,lit);
      c=mix(g,vec3(.40,.175,.085),pow(1.-z,1.9)*.74);c+=vec3(.42,.22,.10)*smoothstep(.030,.0,v)*lit*.35;}}
  return c*(.95+.10*hash(floor(p*620.)));}

// Mind: one length of silk, always folding.
float slow(vec2 p){float v=0.,a=.6;for(int i=0;i<3;i++){v+=a*noise(p);p=mat2(1.24,.93,-.93,1.24)*p+7.3;a*=.36;}return v;}
float fold(vec2 p){vec2 q=mat2(.86,.5,-.5,.86)*p*vec2(1.5,1.5);q=vec2(q.x*.55,q.y*1.25);
  vec2 a=vec2(slow(q+t*.022),slow(q+vec2(5.2,1.3)-t*.018));float h=slow(q+3.1*a);return .5+.5*sin(h*11.+a.x*4.);}
vec3 mind(vec2 p){float e=.004;float h=fold(p);vec3 n=normalize(vec3(h-fold(p+vec2(e,0.)),h-fold(p+vec2(0.,e)),e*5.5));
  float l=max(0.,dot(n,normalize(vec3(-.55,.62,.50))));float s=pow(max(0.,dot(n,normalize(vec3(-.32,.40,.86)))),16.);
  vec3 c=mix(vec3(.12,.055,.30),vec3(.42,.12,.34),slow(p*1.3+2.));
  return c*(.05+.62*l*l)+vec3(.80,.58,.92)*s*.17+vec3(.006,.004,.014);}

float star(vec2 q,float k,float cut){vec2 i=floor(q*k),f=fract(q*k)-.5;float h=hash(i);if(h<cut)return 0.;
  vec2 o=vec2(hash(i+3.1),hash(i+7.7))-.5;float b=pow((h-cut)/(1.-cut),5.);
  return exp(-dot(f-o*.7,f-o*.7)*mix(300.,70.,b))*(.20+b*1.2)*(.85+.15*sin(t*1.5+h*900.));}
vec3 space(vec2 p){float a=t*.0035;p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;vec2 q=mat2(.80,.60,-.60,.80)*p;
  float band=exp(-pow((q.y+.07*sin(q.x*2.4))*2.5,2.));float n=fbm(q*2.3+2.),d=fbm(q*4.6+vec2(9.,1.)+n);
  float glow=band*smoothstep(.25,.85,n+.12);float dust=smoothstep(.46,.70,d)*exp(-pow(q.y*4.6,2.));
  vec3 c=vec3(.004,.006,.014)+glow*mix(vec3(.075,.105,.23),vec3(.30,.17,.20),smoothstep(.40,.72,d+.1*n))*.80;c*=1.-.80*dust;
  c+=(star(p,62.,.915-band*.13)+star(p+7.,118.,.90-band*.28)*.55+star(p+3.,20.,.972)*1.7)*mix(vec3(.74,.83,1.),vec3(1.,.88,.74),noise(p*31.))*(1.-.6*dust);
  return c;}

// Intellect: a shaft of light entering a dark room, and the dust it makes visible.
vec3 intellect(vec2 p){vec2 o=vec2(-1.05,1.05);vec2 d=p-o;float r=length(d),a=atan(d.y,d.x);
  float s=fbm(vec2(a*9.+t*.012,3.))*.6+fbm(vec2(a*27.-t*.017,8.))*.4;float cone=exp(-pow((a+.80)*2.35,2.));
  float k=smoothstep(.34,.66,s)*cone*exp(-r*.62);float haze=.62+.76*fbm(p*2.1+vec2(t*.03,-t*.02));
  vec3 c=vec3(.017,.013,.010)+vec3(1.,.66,.29)*k*haze*.70+vec3(1.,.72,.38)*exp(-r*2.3)*.42;
  float m=0.;for(int i=0;i<3;i++){float f=float(i);vec2 g=p*(9.+f*7.)+vec2(t*.10+f*5.,-t*.07+sin(t*.2+f)*.4);vec2 u=fract(g)-.5;float h=hash(floor(g)+f*13.);
    m+=step(.80,h)*exp(-dot(u+(h-.9)*2.,u+(h-.9)*2.)*mix(140.,520.,h));}
  return c+vec3(1.,.80,.52)*m*(k*1.5+.025);}

// Air: cloud, lit from one side, shading itself.
float vapour(vec2 p){vec2 q=vec2(p.x*.95-t*.020,p.y*1.75);return fbm(q*1.5+1.35*fbm(q*.9+vec2(t*.011,3.)));}
vec3 air(vec2 p){float n=vapour(p);float s=0.;for(int i=1;i<4;i++)s+=max(0.,vapour(p+vec2(-.035,.055)*float(i))-.40);
  float dn=smoothstep(.36,.74,n);float l=exp(-s*3.1);
  vec3 sky=mix(vec3(.050,.105,.165),vec3(.018,.045,.085),smoothstep(-.6,.6,p.y));
  return mix(sky,mix(vec3(.040,.065,.090),vec3(.46,.52,.56),l),dn*.86);}

// Water: light bent by the surface and gathered into lines on the floor below.
float cells(vec2 p,float s){vec2 g=floor(p),f=fract(p);float a=9.,b=9.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y));vec2 h=vec2(hash(g+o),hash(g+o+41.7));
    vec2 q=o+.5+.42*sin(t*s+6.2832*h)-f;float d=length(q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
vec3 water(vec2 p){vec2 q=vec2(p.x,p.y*1.25)+.17*vec2(fbm(p*3.4+t*.07),fbm(p*3.4+9.-t*.06));
  float a=cells(q*4.2,.55),b=cells(q*6.6+3.7,.72);float w=exp(-a*9.)*.75+exp(-b*8.)*.5;w=w*w*.62+exp(-a*30.)*.35;
  float lit=exp(-length(p-vec2(-.55,.70))*1.15);float soft=fbm(p*1.7+vec2(t*.03,0.));
  return mix(vec3(.003,.020,.036),vec3(.010,.120,.150),lit*(.6+.7*soft))+vec3(.40,.90,.84)*w*(.035+.55*lit)*(.4+soft);}

vec3 pick(float k,vec2 p){
  if(k<-.5)return rest(p);if(k<.5)return ego(p);if(k<1.5)return fire(p);if(k<2.5)return earth(p);
  if(k<3.5)return mind(p);if(k<4.5)return space(p);if(k<5.5)return intellect(p);if(k<6.5)return air(p);return water(p);}
void main(){vec2 p=(gl_FragCoord.xy-mid)/size;
  // The new element opens outward from the one who stays still.
  vec3 c=pick(to,p);if(mixv<1.)c=mix(pick(from,p),c,smoothstep(0.,.75,mixv*2.4-length(p)-.12*fbm(p*3.)));
  float ring=exp(-pow((length(p)-.42)*6.5,2.));c*=1.-.24*ring;c*=1.-.45*smoothstep(.45,1.3,length(p*vec2(.8,1.)));
  c=min(c*(1.+c*.2)/(1.+c*.6),1.);float lum=dot(c,vec3(.21,.72,.07));c=max(mix(vec3(lum),c,1.22),0.);c=mix(c,c*c*(3.-2.*c)*1.2,.5);
  c=hold(c,.15,smoothstep(.27,.36,length(p)));c=hold(c,.11,behindWords(p));c=pow(max(c,0.),vec3(1./2.2));
  c=mix(vec3(.024,.043,.067),c,smoothstep(0.,.17,gl_FragCoord.y/res.y));
  gl_FragColor=vec4(c+(hash(gl_FragCoord.xy+fract(t)*60.)-.5)*.026,1.);}`

export function createField(canvas: HTMLCanvasElement, wheel: HTMLElement, still: boolean) {
  let from = -1
  let to = -1
  let next = -1
  let progress = 1
  let last = 0
  const stage = createStage(canvas, wheel, still, (gl) => {
    const pass = createPass(gl, fragment)
    if (!pass) return null
    return (frame) => {
      const step = still ? 1 : Math.min(0.05, Math.max(0, frame.time - last))
      last = frame.time
      // A change of mind hurries the current change along instead of cutting it short.
      progress = Math.min(1, progress + step / (next === to ? 1.5 : 0.3))
      if (progress === 1 && next !== to) {
        from = to
        to = next
        progress = still ? 1 : 0
      }
      pass.set('res', frame.width, frame.height)
      pass.set('mid', ...frame.centre)
      pass.set('size', frame.size)
      pass.set('t', frame.time)
      pass.set('from', from)
      pass.set('to', to)
      pass.set('mixv', 1 - (1 - progress) ** 1.6)
      gl.viewport(0, 0, frame.width, frame.height)
      pass.draw()
    }
  })
  if (!stage) return null
  return {
    show(mode: number) {
      next = mode
      stage.refresh()
    },
    stop: stage.stop,
  }
}
