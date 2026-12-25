import { createPass, createStage, NOISE } from '@/components/zen/gl'

/** Eight places, painted with one camera and one grade, each also held in a drop of water. */
const fragment = `
precision highp float;
uniform vec2 res; uniform vec2 mid; uniform float size; uniform float t; uniform float turn;
uniform float from; uniform float to; uniform float x; uniform vec2 look;
${NOISE}
float fbm3(vec2 p){float v=0.,a=.55;for(int i=0;i<3;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return v;}
float ridge(vec2 p){float v=0.,a=.5,w=1.;for(int i=0;i<6;i++){float n=1.-abs(2.*noise(p)-1.);n*=n;v+=a*n*w;w=clamp(n*1.6,0.,1.);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}

vec3 rest(vec2 p){float r=length(p);return vec3(.004,.007,.010)+vec3(.035,.055,.070)*exp(-r*r*2.6)*(.4+1.1*fbm3(p*1.6+t*.02));}

// Founder: first light, above the weather.
vec2 dawn(){return vec2(-min(.66,mid.x/size-.10),.050);}
vec3 founder(vec2 p){vec2 s=dawn();float r=length((p-s)*vec2(1.,1.12));
  vec3 c=mix(vec3(.80,.30,.10),vec3(.055,.075,.17),smoothstep(-.02,.62,p.y));c+=vec3(1.,.52,.20)*(1.05*exp(-r*5.6)+.30*exp(-r*1.5));c=mix(c,mix(vec3(1.9,.95,.34),vec3(2.0,1.35,.66),smoothstep(-.03,.03,p.y-s.y)),smoothstep(.042,.030,length(p-s)));
  float ci=fbm(vec2(p.x*1.3+t*.006,p.y*5.5));c+=vec3(.9,.36,.17)*smoothstep(.48,.85,ci)*.30*smoothstep(.05,.3,p.y);
  // Nearest bank first, stopping once nothing further shows through.
  vec3 near=vec3(0.);float gone=1.;
  for(int i=0;i<7;i++){float k=6.-float(i),z=k/6.;float f=mix(3.4,.95,z);vec2 q=vec2(p.x*f+k*9.1+t*.010*(1.+z*2.),k*2.7);
    float top=mix(.030,-.60,z*z*.75+z*.25)+mix(.045,.24,z)*(fbm3(q)-.42)+.03*noise(q*vec2(5.,1.)+3.);
    float d=(top-p.y)/mix(.05,.22,z);if(d<-.76)continue;float puff=fbm(vec2(p.x*f*2.6+k*4.-t*.012,(p.y-top)*f*4.2+k));
    float a=smoothstep(-.20,.55,d+(puff-.5)*1.1);float rim=exp(-max(d,0.)*2.4);
    vec3 lit=mix(vec3(1.,.46,.18),vec3(.34,.13,.14),z);vec3 sh=mix(vec3(.50,.19,.11),vec3(.028,.026,.060),pow(z,.7));
    near+=gone*a*mix(sh,lit,clamp((rim*(.35+puff)+.30*(puff-.45))*(.55+.95*exp(-r*1.7)),0.,1.)*mix(1.,.55,z));gone*=1.-a;if(gone<.01)break;}
  return c*gone+near;}

// Builder: a hall of carved stone, one column after another.
float hall(vec3 q){float z=mod(q.z,1.5)-.75;vec2 c=vec2(abs(q.x)-1.02,z);float r=length(c);float a=atan(c.y,c.x);
  float band=smoothstep(.02,.0,abs(abs(q.y+.10)-.34)-.018)*.030+smoothstep(.02,.0,abs(q.y+.10)-.03)*.022;
  float col=r-(.150+band+.006*cos(a*16.)*step(abs(q.y+.1),.30));
  vec2 b=abs(c);float cap=max(max(b.x,b.y)-mix(.17,.30,smoothstep(.42,.74,q.y)),.40-q.y);float base=max(max(b.x,b.y)-.235,q.y+.50);
  float beam=max(abs(abs(q.x)-1.02)-.21,.74-q.y);float cross=max(abs(z)-.17,.84-q.y);
  float wall=2.35-abs(q.x);return min(min(min(col,cap),min(base,beam)),min(min(cross,wall),min(q.y+.70,1.12-q.y)));}
vec3 builder(vec2 p){vec3 o=vec3(look.x*.10,look.y*.04,t*.05);vec3 d=normalize(vec3(p.x,p.y+.03,.92));float s=.05;float h=1.;
  for(int i=0;i<64;i++){h=hall(o+d*s);if(h<.0018*s||s>16.)break;s+=h*.82;}
  vec3 q=o+d*s;vec2 e=vec2(.0025,0.);vec3 n=normalize(vec3(hall(q+e.xyy)-hall(q-e.xyy),hall(q+e.yxy)-hall(q-e.yxy),hall(q+e.yyx)-hall(q-e.yyx)));
  // Sun falls in from the left; each column's shadow is worked out exactly.
  vec3 l=normalize(vec3(-.80,.52,-.22));float sh=1.;
  if(q.x>-1.02){float u=(q.x+1.02)/.80;float zz=mod(q.z-l.z/length(l)*0.-.275*u,1.5)-.75;float yy=q.y+.65*u;sh=smoothstep(.15,.24,abs(zz))*smoothstep(.76,.70,yy);}
  if(q.x>1.02+.0){float u=(q.x-1.02)/.80;sh*=smoothstep(.15,.22,abs(mod(q.z-.275*u,1.5)-.75));}
  float ao=clamp(hall(q+n*.10)/.10,0.,1.)*.6+.4*clamp(hall(q+n*.30)/.30,0.,1.);
  float grain=.80+.34*fbm3(vec2(q.z+q.x,q.y)*7.)-.10*hash(floor((q.xy+q.zz)*160.));
  vec3 al=vec3(.62,.36,.20)*grain;vec3 c=al*(vec3(1.,.68,.38)*1.65*max(dot(n,l),0.)*sh+ao*(vec3(.105,.085,.10)+vec3(.24,.13,.06)*max(-n.z*.6-n.x*.3+.3,0.)));
  c=mix(vec3(1.,.60,.30)*.78,c,exp(-pow(s*.105,1.5)));
  float beamlit=0.;for(int i=0;i<10;i++){float w=(float(i)+.5+.5*hash(p*91.))*.55;vec3 m=o+d*min(w,s);float u=(m.x+1.02)/.80;if(m.x>-1.02&&m.x<1.02)beamlit+=smoothstep(.15,.30,abs(mod(m.z-.275*u,1.5)-.75))*smoothstep(.76,.55,m.y+.65*u)*step(w,s);}
  return c+vec3(1.,.56,.26)*beamlit*.0145;}

// Investor: old trees, and the light that reaches the floor.
vec3 investor(vec2 p){vec2 sun=vec2(-.18,.50);float r=length(p-sun);vec3 c=mix(vec3(.10,.19,.08),vec3(.62,.66,.24),exp(-r*2.1));c=mix(c,vec3(.10,.19,.085),smoothstep(-.05,-.5,p.y));
  vec3 near=vec3(0.);float gone=1.;
  for(int i=0;i<7;i++){vec3 back=c;c=vec3(0.);float T=1.;float k=6.-float(i),z=k/6.;float f=mix(9.,1.25,pow(z,.8));float X=p.x*f+k*5.3+look.x*z*.25;float id=floor(X),u=fract(X)-.5;float h=hash(vec2(id,k));
    float lean=(h-.5)*.16*(p.y+.4);float w=mix(.085,.20,hash(vec2(id,k+9.)));float bend=.035*sin(p.y*f*1.1+h*20.);float flare=.10*exp(-(p.y+.62-z*-.0)*f*.9);
    float d=abs(u-(h-.5)*.42-lean-bend)-w-flare*.5;float a=smoothstep(.018*f*.35,-.006,d)*step(.22,hash(vec2(id,k+4.)));
    float bark=a>0.?fbm3(vec2(u*16.+id*3.,p.y*f*1.6)):0.;float side=smoothstep(w,-w,(u-(h-.5)*.42-lean-bend)*sign(X/f-k*5.3/f-sun.x));
    vec3 fog=mix(vec3(.22,.32,.12),vec3(.022,.046,.026),pow(z,.7));vec3 tr=mix(fog,vec3(.012,.020,.012)+vec3(.18,.20,.07)*pow(1.-clamp(side,0.,1.),3.)*(1.-z*.45)+bark*vec3(.030,.034,.016),pow(z,.55)*.96);
    c=mix(c,tr,a);T*=1.-a;
    if(p.y<-.17-.40*z*z){float g=-.30-.40*z*z+.085*fbm(vec2(X*1.9,k*3.))+.035*noise(vec2(X*17.,k));float fern=smoothstep(.0,.02,g-p.y);T*=1.-fern;if(fern>0.)c=mix(c,mix(fog*.62,vec3(.008,.018,.008),pow(z,.6))*(.7+.9*fbm3(vec2(X*7.,p.y*f*7.))),fern);}
    float hi=(p.y-.34-.16*z)*1.25;if(hi>-.40){float lf=fbm(vec2(X*1.5+t*.006,p.y*f*1.3+k*5.));float can=smoothstep(.02,.09,lf-.60+hi);T*=1.-can*.93;if(can>0.)c=mix(c,mix(fog*1.1,vec3(.010,.026,.010),pow(z,.7))*(.6+1.1*noise(vec2(X*19.,p.y*f*19.))),can*.93);}
    c+=vec3(.20,.24,.08)*(1.-z)*.045*exp(-r*1.2);near+=gone*c;gone*=T;c=back;if(gone<.01)break;}
  c=c*gone+near;
  vec2 o=p-vec2(-.42,1.05);float an=atan(o.x,-o.y);float ray=fbm3(vec2(an*11.,2.+t*.02))*.6+fbm3(vec2(an*31.,7.-t*.02))*.4;
  c+=vec3(.72,.70,.27)*smoothstep(.40,.74,ray)*exp(-pow((an-.42)*2.1,2.))*exp(-length(o)*.85)*.62;return c;}

// Writer: ink let go in still water.
vec3 writer(vec2 p){vec2 q=p*vec2(1.25,1.05)+vec2(0.,t*.012);vec2 a=vec2(fbm3(q*1.2+vec2(0.,t*.02)),fbm3(q*1.2+vec2(4.7,1.9)));vec2 b=vec2(fbm3(q*1.5+3.4*a+vec2(1.7,9.2)),fbm3(q*1.5+3.4*a+vec2(8.3,2.8)-t*.014));
  float n=fbm(q*1.3+3.0*b);vec2 e=vec2(.012,0.);float gx=fbm3(q*1.3+3.*b+e.xy*4.)-fbm3(q*1.3+3.*b),gy=fbm3(q*1.3+3.*b+e.yx*4.)-fbm3(q*1.3+3.*b);
  float d=smoothstep(.36,.66,n);float edge=exp(-pow((n-.47)*15.,2.));float lit=clamp(.5+(gx*-.7+gy)*9.,0.,1.);
  vec3 w=mix(vec3(.10,.165,.23),vec3(.27,.36,.43),smoothstep(.75,-.2,length(p-vec2(-.45,.42))));
  vec3 ink=mix(vec3(.004,.007,.030),vec3(.045,.080,.27),lit*.75);vec3 c=mix(w,ink,d*.985);c+=vec3(.10,.16,.36)*edge*lit*.42;return c;}

// Podcaster: a voice arriving on dark water.
vec3 podcaster(vec2 p){float z=1./(1.02-p.y*.82);vec2 w=vec2(p.x,p.y+.02)*z*2.25;w.y*=1.45;vec2 g=vec2(0.);
  for(int i=0;i<4;i++){float k=float(i);vec2 s=i==0?vec2(0.):vec2(sin(k*2.4)*1.9,cos(k*1.7)*1.5+.3);vec2 d=w-s;float r=length(d)+.001;float f=i==0?21.:29.;float am=(i==0?1.:.42)*exp(-r*(i==0?.62:1.2));g+=d/r*cos(r*f-t*(i==0?2.3:3.1)+k)*am;}
  g+=.10*(vec2(fbm3(w*5.+t*.2),fbm3(w*5.+9.-t*.17))-.45);vec3 n=normalize(vec3(-g*.40,1.));vec3 v=normalize(vec3(p.x,p.y-.75,-1.));vec3 r=reflect(v,n);
  float u=r.y*.5+.5;float key=exp(-pow((r.x+.42)*3.0,2.)-pow((r.y-.18)*3.4,2.));float key2=exp(-pow((r.x-.62)*3.4,2.)-pow((r.y+.05)*3.,2.));
  vec3 c=mix(vec3(.012,.006,.032),vec3(.10,.035,.20),u)+vec3(1.,.30,.58)*key*.88+vec3(.24,.26,1.)*key2*.74;float sp=pow(max(dot(r,normalize(vec3(-.30,.45,.80))),0.),60.);
  return c+vec3(1.,.72,.90)*sp*.75;}

// Reader: a library with no far wall.
vec3 reader(vec2 p){p+=look*.02;float wx=.80,hy=.66;float zw=wx/max(abs(p.x),.001),zf=hy/max(abs(p.y+.02),.001);float z=min(zw,zf);vec3 q=vec3(p.x*z,(p.y+.02)*z,z+t*.030);
  vec3 lamp=vec3(1.,.55,.23);vec3 c;float lz=mod(q.z,2.2)-1.1;float near=exp(-z*.13);
  if(zw<zf){float row=.235;float y=(q.y+hy)/row;float ry=floor(y),fy=fract(y);float X=q.z*19.;float id=floor(X);float j=.5*(hash(vec2(id,ry))-.5);float fx=fract(X);if(fx<.25+j*.5&&hash(vec2(id-1.,ry))>.45){id-=1.;}
    float h=hash(vec2(id,ry+3.)),hh=.66+.22*hash(vec2(id,ry+7.));float ux=abs(fx-.5)*2.;float soft=clamp(1.-z*.12,0.,1.);
    vec3 b=h<.28?vec3(.20,.040,.030):h<.48?vec3(.050,.085,.060):h<.66?vec3(.045,.060,.105):h<.84?vec3(.23,.115,.050):vec3(.26,.20,.14);b*=.55+.9*hash(vec2(id,ry+5.));
    float gold=smoothstep(.028,.012,abs(fy-hh*.80))+smoothstep(.028,.012,abs(fy-hh*.72))+.8*smoothstep(.022,.010,abs(fy-hh*.24));gold*=step(.40,hash(vec2(id,ry+8.)));
    float round=mix(.75,sqrt(max(1.-ux*ux*.93,0.)),soft);c=b*round;c=mix(c,vec3(.95,.56,.20)*round,gold*.62*soft);float gap=smoothstep(hh,hh+.012,fy);c=mix(c,vec3(.010,.005,.003),gap);
    float board=smoothstep(.055,.045,fy)+smoothstep(.985,.995,fy);c=mix(c,vec3(.17,.075,.030)*(.8+.5*noise(vec2(q.z*3.,q.y*60.))),clamp(board,0.,1.));
    float post=smoothstep(.055,.045,abs(lz));c=mix(c,vec3(.13,.055,.022)*(.8+.5*noise(vec2(q.z*50.,q.y*3.))),post);c*=.35+.65*smoothstep(-.02,.22,fy*(1.-fy)*2.);
    float li=exp(-dot(vec2(lz*.95,q.y-.12),vec2(lz*.95,q.y-.12))*2.9);c*=lamp*(.10+3.3*li);
  }else if(p.y<0.){float pl=noise(vec2(q.x*26.,floor(q.z*1.2)*7.))*.4+.7;c=vec3(.105,.045,.020)*pl;float run=smoothstep(.36,.34,abs(q.x));c=mix(c,vec3(.19,.022,.020)*(.8+.3*noise(q.xz*vec2(90.,40.)))*(1.-.5*smoothstep(.02,.0,abs(abs(q.x)-.31))),run);c*=lamp*(.40+1.7*exp(-dot(vec2(q.x*.8,lz),vec2(q.x*.8,lz))*1.8));
  }else{float bm=smoothstep(.16,.14,abs(lz));c=mix(vec3(.055,.024,.012),vec3(.11,.048,.020),bm)*lamp*(.7+1.3*exp(-dot(vec2(q.x,lz),vec2(q.x,lz))*1.4));}
  c=mix(lamp*.62,c,near*(1.-smoothstep(5.,17.,z)));
  for(int i=0;i<4;i++){float k=float(i);float Z=(k+1.)*2.2-1.1-mod(t*.030,2.2)+.55;if(Z<.6)continue;for(int sgn=0;sgn<2;sgn++){vec2 g=vec2(sgn==0?-.66:.66,.12)/Z;float r=length(p-g+vec2(0.,.02))*Z;c+=lamp*(.055/(r*r*16.+.05)*.36+1.1*exp(-pow(r/.034,2.)))*exp(-Z*.16)*(.96+.04*sin(t*7.+k*3.));}}
  return c;}

// Yogi: snow ranges at first light, each fainter than the one before it.
vec3 yogi(vec2 p){vec3 c=mix(vec3(.60,.32,.31),vec3(.022,.045,.125),smoothstep(-.02,.52,p.y));
  vec2 m=vec2(.62,.33);float r=length(p-m);c+=vec3(.30,.36,.48)*exp(-r*9.)*.4;c=mix(c,vec3(2.1,2.0,1.8)*(.78+.36*fbm3((p-m)*30.)),smoothstep(.0300,.0280,r));
  vec2 g=p*46.;float h=hash(floor(g));vec2 f=fract(g)-.5;c+=step(.955,h)*exp(-dot(f,f)*170.)*smoothstep(.16,.5,p.y)*.8;
  vec3 near=vec3(0.);float gone=1.;
  for(int i=0;i<6;i++){float k=5.-float(i),z=k/5.;float s=mix(2.5,.92,z);float X=(p.x+look.x*.012*z)*s+k*7.31+2.2;
    float top=mix(.10,-.50,pow(z,.85))+mix(.17,.40,z)*(ridge(vec2(X*.95,k*3.7))-.36)+z*.30*smoothstep(.22,1.05,abs(p.x));
    float d=top-p.y;if(d<-.004)continue;float a=smoothstep(-.0016,.0016,d);
    // Snow lies along spurs that run down from the ridge; the sun comes from the left.
    vec2 u=vec2(X*1.9+d*s*.55*sin(X*2.3),d*s*1.15+k*5.);float n=ridge(u),e=ridge(u+vec2(.045,.018));float sun=clamp(.42+(e-n)*3.4,0.,1.);
    float snow=smoothstep(.16,.46,n+.30*exp(-d*3.5)-.10);vec3 q=mix(vec3(.040,.044,.070),mix(vec3(.105,.145,.27),vec3(.98,.56,.44),sun*sun*exp(-d*1.5)),snow*.92);
    vec3 air=mix(vec3(.56,.32,.33),vec3(.105,.120,.215),z);q=mix(q,air,mix(.80,.0,pow(z,.75)));
    float mist=smoothstep(.02,mix(.16,.62,z),d+.10*(fbm3(vec2(p.x*2.2+t*.014+k*3.,p.y*5.))-.5));q=mix(q,air*mix(1.05,.62,z),mist*.90);
    near+=gone*a*q;gone*=1.-a;if(gone<.01)break;}
  return c*gone+near;}

// Husband: two lamps set on the same river.
vec2 pair(){float w=mid.x/size;return w>.75?vec2(min(.70,w-.24),-.155):vec2(.27,-.90);}
vec3 husband(vec2 p){float hz=.16;vec3 c;if(p.y>hz){c=mix(vec3(.19,.065,.115),vec3(.018,.018,.050),smoothstep(hz,.60,p.y));float b=hz+.030+.040*fbm3(vec2(p.x*4.,2.))+.022*fbm3(vec2(p.x*13.,6.));c=mix(c,vec3(.016,.010,.020),smoothstep(.003,-.003,p.y-b));
    float i=floor(p.x*58.);float h=hash(vec2(i,3.));vec2 q=vec2((fract(p.x*58.)-.5)/58.,p.y-hz-.005-.022*hash(vec2(i,6.)));c+=vec3(1.,.55,.20)*step(.66,h)*(exp(-dot(q,q)*150000.)*1.5+exp(-dot(q,q)*14000.)*.10);}
  else{float far=.09/(hz-p.y+.004);vec2 w=vec2(p.x*far*9.,far*9.);float n=fbm(w*vec2(1.,1.6)+vec2(t*.10,t*.16))-.5;c=mix(vec3(.17,.058,.100),vec3(.010,.009,.024),smoothstep(0.,.46,hz-p.y+n*.10));c+=vec3(.9,.42,.16)*exp(-(hz-p.y)*16.)*.10*smoothstep(.45,.75,noise(vec2(p.x*34.,far*3.+t*.2)));}
  for(int i=0;i<18;i++){float k=float(i);float a=hash(vec2(k,1.)),b=hash(vec2(k,2.));vec2 l;float s;
    if(i<2){float o=i==0?-1.:1.;l=pair()+vec2(o*.066+.010*sin(t*.23+o),o*.022+.005*sin(t*.5+o*2.));s=1.45;}else{float v=pow(a,1.9);l=vec2((fract(b+t*.0025*(1.-v*.5))-.5)*2.5,hz-.030-v*.52);s=mix(.10,.72,v);if(length((l-pair())*vec2(1.,1.3))<.20)continue;}
    vec2 q=p-l;float fl=1.+.07*sin(t*6.+k*9.)+.05*sin(t*11.3+k);float r=length(q/s);c+=vec3(1.,.47,.13)*(.0019/(r*r+.0024)*.30+exp(-r*9.)*.20)*fl;
    vec2 u=q/s;float fh=clamp((u.y+.017)/.050,0.,1.);float fw=.0098*sqrt(fh)*(1.-fh)*2.2;float fx=u.x+fh*fh*.0035*sin(t*4.3+k*2.);float fa=smoothstep(.0035,-.0025,abs(fx)-fw)*step(.001,fh)*step(fh,.999);c=mix(c,mix(vec3(1.,.42,.08),vec3(1.35,.90,.40),smoothstep(1.,.35,abs(fx)/max(fw,.0005))*smoothstep(1.,.3,fh)),fa);
    float cup=max(abs(u.x)-.034+max(-u.y-.018,0.)*.7,abs(u.y+.027)-.0115);c=mix(c,vec3(.30,.10,.035)+vec3(.6,.25,.07)*smoothstep(-.036,-.016,u.y),smoothstep(.002,-.002,cup));
    if(q.y<-.035*s){float dy=-q.y/s;float wob=(fbm3(vec2(p.x*20./s+k,p.y*95./s+t*1.1))-.5)*.070*(dy*4.+.3);float st=exp(-pow((u.x+wob)/(.012+dy*.055),2.))*exp(-dy*3.6);float br=smoothstep(.30,.62,noise(vec2(p.x*24./s+k*3.,p.y*150./s+t*1.7)));c+=vec3(1.,.50,.15)*st*br*fl*mix(.45,1.,s);}}
  return c;}

vec3 pick(float k,vec2 p){if(k<-.5)return rest(p);if(k<.5)return founder(p);if(k<1.5)return builder(p);if(k<2.5)return investor(p);if(k<3.5)return writer(p);if(k<4.5)return podcaster(p);if(k<5.5)return reader(p);if(k<6.5)return yogi(p);return husband(p);}
float stop(float k){if(k<-.5)return 1.;if(k<.5)return .60;if(k<1.5)return .50;if(k<2.5)return .52;if(k<3.5)return .62;if(k<4.5)return .80;if(k<5.5)return .62;if(k<6.5)return .44;return 1.;}
vec2 frame(float k){return k>6.5?pair()+vec2(0.,.035):k>5.5?vec2(-.42,.0):k>-.5&&k<.5?dawn()+vec2(.06,-.03):vec2(0.);}
vec3 film(vec3 c){float l=dot(c,vec3(.21,.72,.07));c=max(mix(vec3(l),c,1.12),0.);c=min(c*(1.+c*.12)/(1.+c*.52),1.);return mix(c,c*c*(3.-2.*c)*1.18,.45);}
const float RING=.355; const float DROP=.070;
vec2 seat(float k){float a=(k+turn)*.7853982;return RING*vec2(sin(a),cos(a));}

void main(){vec2 p=(gl_FragCoord.xy-mid)/size;float px=1./size;
  vec3 c;float rim=0.;
  // The drop's world pours out of it: its edge bends light until it has filled the screen.
  if(x>=1.)c=pick(to,p)*stop(to);else{vec2 s=to<-.5?vec2(0.):seat(to);float R=DROP*.9+3.1*x*x*(1.6-.6*x);float d=length(p-s);float e=d/R;
    if(e<1.){float open=smoothstep(.02,.40,x);vec2 q=mix((p-s)/DROP*.36+frame(to),p,open);q-=(p-s)/max(d,.001)*pow(e,9.)*.20*(1.-x);c=pick(to,q)*mix(1.,stop(to),smoothstep(0.,.5,x));rim=pow(e,22.)*(1.-smoothstep(.3,1.,x));}else{float g=exp(-(e-1.)*R*22.);c=pick(from,p+(p-s)/d*g*.03)*stop(from)*(1.-.55*g*(1.-x));}
    c+=vec3(.9,.95,1.)*rim*.16;}
  c=film(c);c*=1.-.32*smoothstep(.5,1.3,length(p*vec2(.8,1.)));
  c=hold(c,.62,1.);float side=smoothstep(.30,.42,abs(p.x));c=hold(c,.155,max(smoothstep(.46,.54,p.y),max(smoothstep(-.27,-.34,p.y)*side,smoothstep(-.44,-.52,p.y)))*(to>6.5?1.-x*exp(-pow(length(p-pair()-vec2(0.,.012))/.10,4.)):1.));
  // Darker where the names sit, under each drop.
  float m=0.;for(int i=0;i<8;i++){vec2 q=(p-seat(float(i))+vec2(0.,DROP+.030))/vec2(.095,.036);m=max(m,exp(-pow(dot(q,q),1.4)*.5));}c=hold(c,.13,m);
  for(int i=0;i<8;i++){float k=float(i);vec2 l=(p-seat(k))/DROP;float d=length(l);if(d>1.7)continue;
    c*=1.-.42*exp(-pow(max(length(l-vec2(.05,-.16))-.93,0.)*4.4,1.3))*step(1.,d);if(d<1.+2.*px/DROP){
      float z=sqrt(max(1.-d*d,0.));vec2 q=l*(.27+.17*(1.-z));float on=k==to?smoothstep(0.,.5,x):k==from?1.-smoothstep(.2,.9,x):0.;
      vec3 w;if(on<.99){w=film(pick(k,q+frame(k)));if(on>.01)w=mix(w,film(pick(to,seat(k)-l*(.20+.16*(1.-z)))*stop(to)*1.25),on);}else w=film(pick(to,seat(k)-l*(.20+.16*(1.-z)))*stop(to)*1.25);
      w*=.80+.34*z;w=mix(w,w*.35,smoothstep(.72,1.,d)*.75);float f=pow(1.-z,3.2);w+=vec3(.80,.88,1.)*f*(.10+.26*smoothstep(-.5,1.,l.y));
      w+=vec3(1.)*(.85*exp(-dot(l-vec2(-.40,.50),l-vec2(-.40,.50))*46.)+.14*smoothstep(.13,.0,abs(length(l-vec2(.02,-.02))-.80))*smoothstep(.25,.95,dot(normalize(l+1e-4),normalize(vec2(.55,-.8)))));
      c=mix(c,w,smoothstep(1.+1.2*px/DROP,1.-1.2*px/DROP,d));}}
  c=pow(max(c,0.),vec3(1./2.2));c=mix(vec3(.024,.043,.067),c,smoothstep(0.,.15,gl_FragCoord.y/res.y));
  gl_FragColor=vec4(c+(hash(gl_FragCoord.xy+fract(t)*60.)-.5)*.020,1.);}`

export function createWorlds(canvas: HTMLCanvasElement, wheel: HTMLElement, turn: { current: number }, still: boolean) {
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
    const pass = createPass(gl, fragment)
    if (!pass) return null
    return (f) => {
      const step = still ? 1 : Math.min(0.05, Math.max(0, f.time - last))
      last = f.time
      x = Math.min(1, x + step / (next === to ? 2.1 : 0.4))
      if (x === 1 && next !== to) {
        from = to
        to = next
        x = still ? 1 : 0
      }
      for (let i = 0; i < 2; i++) eased[i] += (look[i] - eased[i]) * Math.min(1, step * 2.2)
      pass.set('res', f.width, f.height)
      pass.set('mid', ...f.centre)
      pass.set('size', f.size)
      pass.set('t', f.time)
      pass.set('turn', turn.current)
      pass.set('from', from)
      pass.set('to', to)
      pass.set('x', x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2)
      pass.set('look', eased[0], eased[1])
      gl.viewport(0, 0, f.width, f.height)
      pass.draw()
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
