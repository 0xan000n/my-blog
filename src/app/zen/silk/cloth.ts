import { createStudio, HEAD, type Target } from '@/components/zen/studio'

/** The cloth: silk gathered at a ring around the portrait and let fall outwards. Drawn first as height. */
const folds = `${HEAD}
uniform float e;
float ss(float a,float b,float v){return smoothstep(a,b,v);}
float fold(float a){return pow(.5+.5*sin(a+.75*sin(a+.6)),1.25);}
void main(){vec2 p=at();float r=length(p)+1e-4,a=atan(p.x,p.y);vec2 d=p/r;
  float w=fbm3(d*1.7+vec2(r*1.1-t*.022,3.)),w2=fbm3(d*2.9+vec2(7.,r*1.7+t*.018)),w3=noise(d*1.2+vec2(r*.8+t*.03,11.));
  // Tight gathers at the ring open into fewer, deeper folds as the cloth falls away.
  float g=ss(.195,.235,r);float h=.0150*fold(a*56.+5.*w2+r*3.)*exp(-max(r-.215,0.)*7.5)*g;
  h+=.0340*fold(a*24.+11.*w+4.*sin(r*4.-t*.10))*ss(.20,.46,r)*mix(1.,.45,ss(.55,1.2,r));
  h+=.0820*fold(a*9.+13.*w3+5.*w+r*2.2)*ss(.28,.95,r)*(.55+.9*w2);
  h+=.050*(noise(p*1.6+vec2(t*.03,-t*.02))-.5)*ss(.25,.8,r);h+=.0050*(fbm3(vec2(a*40.+w*20.,r*9.))-.5)*ss(.25,.6,r);
  // The new dye arrives on a wave.
  float front=e*2.1;float k=(r-front+.10*(w-.5));h+=.030*exp(-k*k*90.)*ss(.0,.12,e)*ss(1.,.75,e);
  float cu=.018*ss(.24,.205,r)*ss(.19,.20,r);h+=cu;o=vec4(h,w,w2,1.);}`

const scene = `${HEAD}
uniform sampler2D cloth; uniform float e;
float ss(float a,float b,float v){return smoothstep(a,b,v);}
float H(vec2 p,float l){return textureLod(cloth,(p*size+mid)/res,l).r;}
// Two dyes for each cloth: the deep one in the folds, and the shot thread that catches the light.
void dye(float k,out vec3 a,out vec3 b,out vec3 z){z=vec3(1.,.66,.25);
  if(k<-.5){a=vec3(.105,.088,.072);b=vec3(.62,.52,.42);z=vec3(1.,.70,.34);}
  else if(k<.5){a=vec3(.26,.050,.006);b=vec3(.84,.30,.050);z=vec3(1.,.78,.32);}
  else if(k<1.5){a=vec3(.012,.036,.105);b=vec3(.90,.30,.11);z=vec3(1.,.62,.30);}
  else if(k<2.5){a=vec3(.010,.085,.045);b=vec3(.40,.62,.13);z=vec3(1.,.80,.34);}
  else if(k<3.5){a=vec3(.008,.018,.115);b=vec3(.16,.36,.98);z=vec3(.76,.86,1.);}
  else if(k<4.5){a=vec3(.095,.010,.150);b=vec3(.98,.20,.62);z=vec3(1.,.62,.48);}
  else if(k<5.5){a=vec3(.155,.012,.022);b=vec3(.72,.22,.07);z=vec3(1.,.70,.30);}
  else if(k<6.5){a=vec3(.060,.074,.100);b=vec3(.50,.58,.70);z=vec3(.92,.96,1.);}
  else{a=vec3(.235,.004,.012);b=vec3(.88,.065,.050);z=vec3(1.,.72,.26);}}
float leaf(vec2 q,float l,float w){float y=q.y/l;if(abs(y)>1.)return 0.;float s=w*sqrt(max(0.,1.-y*y))*(1.-.45*y);return ss(.030,-.030,abs(q.x)-s);}
float petal(vec2 q,float n,float r0,float r1){float r=length(q),a=atan(q.x,q.y);float s=2.*PI/n;a=mod(a+s*.5,s)-s*.5;return leaf(vec2(r*sin(a),r*cos(a)-(r0+r1)*.5),(r1-r0)*.5,(r0+r1)*.5*s*.42);}
// Each identity has its own weave. x is metal thread, y is a second dye.
vec2 weave(float k,vec2 c,float r,float a){vec2 id=floor(c),f=fract(c)-.5;float odd=mod(id.x+id.y,2.);
  if(k<-.5)return vec2(0.);
  if(k<.5){vec2 g=c*.5;vec2 i2=floor(g),q=fract(g)-.5;float o2=mod(i2.x+i2.y,2.);float m=abs(q.x)*1.5+abs(q.y);float s=(ss(.030,.012,abs(m-.17))+ss(.060,.040,m))*o2+ss(.034,.020,length(q))*(1.-o2);float ray=ss(.085,.03,abs(fract(a*36./PI)-.5))*.55*ss(.72,.95,r)*0.;return vec2(clamp(s+ray,0.,1.)*.8,0.);}
  if(k<1.5){vec2 g=c*.5;float j=.10*(noise(vec2(c.x*22.,floor(c.y*9.)))-.5);vec2 q=abs(fract(g+vec2(0.,j))-.5);q=floor(q*12.)/12.;float m=q.x+q.y;float d=step(.36,m)*step(m,.46)+step(m,.16);float z=step(.24,m)*step(m,.30);return vec2(z*.45,d*.62);}
  if(k<2.5){float an=(odd*2.-1.)*.5;vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*f;q.x+=.10*q.y*q.y*(odd*2.-1.);float l=leaf(q,.40,.17);float rib=ss(.018,.006,abs(q.x))*step(abs(q.y),.36)+ss(.02,.006,abs(fract((q.y+abs(q.x)*.9)*7.)-.5)*.14)*l;return vec2(l*ss(.0,.9,1.-l+rib)+ss(.055,.030,abs(l-.5))*0.,l);}
  if(k<3.5){float v=c.y+.42*sin(c.x*PI*.5)+.16*sin(c.x*PI+1.);float s=ss(.16,.09,abs(fract(v)-.5));float thin=ss(.05,.02,abs(fract(v+.36)-.5));return vec2(thin*.5,s*.6);}
  if(k<4.5){float d=length(f);float rg=ss(.05,.02,abs(d-.36))+ss(.045,.02,abs(d-.21))+ss(.085,.06,d);return vec2(rg*mix(.12,.62,odd),0.);}
  if(k<5.5){float row=fract(c.y*2.);float word=step(.30,noise(vec2(c.x*5.5+floor(c.y*2.)*17.,floor(c.y*2.)*3.1)));float s=ss(.17,.11,abs(row-.5))*word;float big=step(5.,mod(id.y,6.));float band=big*(ss(.46,.42,abs(f.y))-ss(.36,.32,abs(f.y))+petal(f,8.,.05,.28));return vec2(mix(s*.40*(.7+.3*noise(c*vec2(40.,3.))),band*.8,big),0.);}
  if(k<6.5){vec2 g=c*.5+.25;vec2 i2=floor(g),q=fract(g)-.5;float o2=mod(i2.x+i2.y,2.);float l=(petal(q,8.,.05,.15)*.8+ss(.022,.010,abs(length(q)-.20)))*o2+ss(.030,.016,length(q))*(1.-o2);return vec2(clamp(l,0.,1.)*.55,0.);}
  float d=length(f);float dot_=ss(.17,.12,d)-ss(.075,.04,d);vec2 g=c/9.;vec2 q=(fract(g)-.5)*9.;float dm=abs(q.x)+abs(q.y);float big=ss(.75,.45,abs(dm-3.2))+ss(1.1,.7,dm);return vec2(dot_*clamp(big,0.,1.)*.85,dot_*(1.-clamp(big,0.,1.))*.8);}
void silk(float k,vec2 p,vec3 n,float h,float ao,float sh,vec4 cl,out vec3 c){vec3 a,b,z;dye(k,a,b,z);float r=length(p),an=atan(p.x,p.y);vec2 d=p/max(r,1e-4);
  // Cloth coordinates drift with the folds, so the pattern bends as silk does.
  vec2 u=vec2(an*72./(2.*PI)+.55*(cl.b-.5)*ss(.24,.6,r),log(r/.2)*72./(2.*PI)-8.*h*ss(.2,.5,r));vec2 w=weave(k,u,r,an)*ss(.268,.274,r);
  float border=ss(.2140,.2165,r)*ss(.2700,.2675,r);if(border>0.){float v=(r-.2150)/.0530;vec2 q=vec2(fract(an*36./PI)-.5,v);float lines=ss(.05,.02,abs(v-.10))+ss(.05,.02,abs(v-.90))+ss(.035,.015,abs(v-.20));float tri=ss(.03,-.03,abs(q.x)*1.25+(v-.28)*.95-.52)*step(.27,v)*step(v,.84);float hole=ss(.10,.06,length(vec2(q.x,(v-.42)*.8)));w=mix(w,vec2(clamp(lines+tri*(1.-hole),0.,1.),0.),border);}
  vec3 lk=normalize(vec3(-.55,.62,.62)+vec3(look*.35,0.)),v=normalize(vec3(-p*.35,1.)),H1=normalize(lk+v),H2=normalize(normalize(vec3(.80,.10,.45))+v);
  vec3 T=normalize(vec3(d,dot(-n.xy/n.z,d))),B=cross(n,T);float sT=dot(T,H1),sB=dot(B,H1),sT2=dot(T,H2);
  float yarn=mix(.78,1.18,noise(vec2(an*560.,r*26.)))*mix(.90,1.08,noise(vec2(an*60.,r*520.)));float slub=.85+.3*noise(vec2(an*130.,r*7.));
  float nl=max(dot(n,lk),0.);float face=pow(1.-max(dot(n,v),0.),1.6);
  vec3 base=mix(a,b,.16+.34*face);base=mix(base,mix(b,z,.45)*.85,w.y*.72);
  c=base*(.05+.62*nl*nl*sh)*ao;float s1=pow(max(1.-sT*sT,0.),34.),s2=pow(max(1.-sB*sB,0.),9.),s3=pow(max(1.-sT2*sT2,0.),26.);
  c+=(b*.62*s1*nl+a*1.0*s2*nl)*sh*ao*yarn*slub+mix(a,b,.5)*s3*.12*ao*yarn;
  // Metal thread lies on top and flashes thread by thread.
  float tw=.55+.9*hash(floor(vec2(an*420.,r*330.)));vec3 gold=z*(.030+.26*nl*sh+1.25*pow(max(dot(n,H1),0.),22.)*sh*tw+.5*s1*nl*sh+.35*pow(max(dot(n,H2),0.),16.))*ao;c=mix(c,gold,clamp(w.x,0.,1.)*.88);}
void main(){vec2 p=at();vec4 cl=textureLod(cloth,gl_FragCoord.xy/res,0.);float ep=max(1.5/size,.0016);float r=length(p);
  vec2 g=vec2(H(p+vec2(ep,0.),0.)-H(p-vec2(ep,0.),0.),H(p+vec2(0.,ep),0.)-H(p-vec2(0.,ep),0.))/(2.*ep);vec3 n=normalize(vec3(-g*1.25,1.));float h=cl.r;
  float ao=clamp(1.-(max(H(p,3.)-h,0.)*20.+max(H(p,4.6)-h,0.)*20.+max(H(p,5.8)-h,0.)*9.),.07,1.);
  vec2 L=vec2(-.66,.75);float sh=1.;for(int i=1;i<9;i++){float u=float(i)*.0135;sh=min(sh,1.-(H(p+L*u,1.6)-h-u*.72)*24.);}sh=ss(-.1,1.,clamp(sh,0.,1.));
  // Dye soaks outward from the middle, darkest at its wet edge.
  float edge=r+.10*(cl.g-.5)+.035*(fbm3(p*13.)-.5);float front=e*2.1;float new_=ss(front+.012,front-.012,edge);if(e>=1.)new_=1.;vec3 c,k;
  if(new_<1.){silk(from,p,n,h,ao,sh,cl,c);}if(new_>0.){silk(to,p,n,h,ao,sh,cl,k);c=new_<1.?mix(c,k,new_):k;}float wet=exp(-pow((edge-front)*16.,2.))*step(.001,e)*step(e,.999);c*=1.-.55*wet;
  // The one thread: a single gold running stitch, passing through every name.
  vec3 za,zb,zz,z0;dye(from,za,zb,z0);dye(to,za,zb,zz);zz=mix(z0,zz,new_);float an=atan(p.x,p.y)-turn*PI/4.;float R=.41+.0016*sin(an*11.+1.)+.0010*sin(an*23.);float th=abs(r-R);float on=ss(.02,.09,abs(fract(an*104./(2.*PI))-.5)*-1.+.5-.09);float th1=ss(.0030,.0014,th)*on;float gap=1.-names(p,.41,vec2(.088,.042));
  c*=1.-.55*ss(.0075,.0020,length(vec2(r-R+.0030,0.)))*on*gap;c=mix(c,zz*(.42+1.1*pow(max(1.-abs(r-R)/.003,0.),2.))*mix(.45,1.1,ao*sh),th1*gap);
  // The portrait looks out through the ring.
  const vec2 C=vec2(.535,.425);const float K=.575;vec2 off=p+vec2(0.,.004)-look*.004;vec2 me=self(off,K,C,0.),shade=self(off-vec2(.024,-.030),K,C,4.6);float in_=ss(.2060,.2040,r);float room=max(in_,step(0.,p.y)*ss(.290,.275,r));
  vec3 da,db,dz,d2,d3;dye(from,da,db,dz);dye(to,d2,d3,dz);da=mix(da,d2,new_);db=mix(db,d3,new_);vec3 back=mix(da*.16,mix(da,db,.35)*.42,ss(.22,-.05,length(p-vec2(-.05,.05))-.06));back*=.55+.45*ss(.206,.150,r);
  c*=1.-.72*shade.y*ss(.36,.24,r)*ss(-.14,-.02,p.y);c=mix(c,back,in_);float hem=ss(.0075,.0035,abs(r-.2095));float rope=.5+.5*sin(atan(p.x,p.y)*150.+(r-.2095)*700.);c=mix(c,zz*(.10+.75*rope*max(.25,dot(normalize(p),normalize(vec2(-.6,.8)))*.5+.5)),hem);
  vec2 rg=vec2(self(off+vec2(.004,0.),K,C,3.).y-self(off-vec2(.004,0.),K,C,3.).y,self(off+vec2(0.,.004),K,C,3.).y-self(off-vec2(0.,.004),K,C,3.).y);float rim=clamp(dot(-rg,normalize(vec2(-.6,.7))),0.,1.);
  vec3 tint=mix(vec3(1.),db/max(max(db.r,db.g),db.b),.26);vec3 body=me.x*me.x*tint*1.02+db*rim*.14*(.3+me.x);body*=mix(1.,mix(.35,1.,ss(.0,.03,.205-r)),ss(.03,-.04,p.y));c=mix(c,body,me.y*room);
  float out_=1.-me.y*room;c*=mix(1.,.22,ss(.30,1.10,length((p-vec2(-.10,.10))*vec2(.84,1.))));c*=mix(1.,.55,out_*ss(.40,.60,p.y));c=film(c*1.05);
  c*=1.-.45*out_*names(p,.41,vec2(.125,.062));c=hold(c,.15,out_*names(p,.41,vec2(.098,.048)));c=hold(c,.13,out_*max(max(ss(-.27,-.40,p.y)*ss(.30,.44,abs(p.x)),ss(.47,.54,p.y)),ss(-.47,-.55,p.y)));if(mid.x/size<.75)c=hold(c*mix(1.,.5,out_*ss(-.38,-.60,p.y)),.10,ss(-.46,-.53,p.y));
  o=print(c);}`

export function createCloth(canvas: HTMLCanvasElement, wheel: HTMLElement, turn: { current: number }, still: boolean) {
  return createStudio(canvas, wheel, turn, still, 2.8, (studio) => {
    const shape = studio.pass(folds)
    const draw = studio.pass(scene)
    let height: Target | null = null
    return (f) => {
      const [w, h] = [Math.ceil(f.width / 2), Math.ceil(f.height / 2)]
      if (!height || height.width !== w || height.height !== h) {
        if (height) studio.drop(height)
        height = studio.target(w, h)
      }
      const e = f.x * f.x * (3 - 2 * f.x) * 0.35 + f.x * 0.65
      const all = studio.common(f)
      shape({ ...all, e, res: [w, h], mid: [f.centre[0] / 2, f.centre[1] / 2], size: f.size / 2 }, height)
      draw({ ...all, e, cloth: height.texture })
    }
  })
}
