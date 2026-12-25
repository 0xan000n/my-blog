import { createStudio, HEAD } from '@/components/zen/studio'

/** Shared by both carvings: beads, petals and weather. Lengths are in wheel widths. */
const CHISEL = `
float ss(float a,float b,float v){return smoothstep(a,b,v);}
float dome(float d,float r){d/=r;return r*sqrt(max(0.,1.-d*d));}
// n round beads on a circle of radius R.
float beads(float r,float a,float R,float n,float rad){float u=(fract(a*n/(2.*PI))-.5)*2.*PI*R/n;return dome(length(vec2(u,r-R)),rad);}
// n petals pointing outward between r0 and r1, each with a rim and a rib.
float petals(float r,float a,float r0,float r1,float n,float off){float v=(r-r0)/(r1-r0);if(v<0.||v>1.)return 0.;float u=fract(a*n/(2.*PI)+off)-.5;
  float w=.47*pow(sin(PI*pow(mix(.16,1.,v),1.25)),.55);float e=w-abs(u);if(e<0.)return 0.;float in_=ss(0.,.09,e);return in_*(.55+.45*v)*(1.-.45*ss(.07,.17,e))+.35*ss(.05,.0,abs(u))*ss(.95,.5,v)*in_;}
float moulding(float r,float R,float w){return dome(r-R,w);}
float worn(vec2 q){float v=fbm(q*5.+3.);return mix(.55,1.,ss(.30,.62,v));}
float weather(vec2 q){float pits=ss(.66,.80,noise(q*95.))*.0016+ss(.70,.84,noise(q*41.+9.))*.0030;return .0050*(fbm3(q*5.)-.5)+.0011*(fbm(q*46.+4.)-.5)+.0006*(noise(q*360.)-.5)-pits*.45;}
`

/** The wheel, carved once at full detail and kept as a height map. It is the part that turns. */
const wheelMap = `${HEAD}${CHISEL}
void main(){vec2 q=(gl_FragCoord.xy/res-.5)*1.28;float r=length(q),a=atan(q.x,q.y);float body=-.024+.0012*cos(a*128.)*ss(.24,.30,r),cut=0.;
  // Eight great spokes, swelling to hold a medallion each.
  float al=mod(a+PI/8.,PI/4.)-PI/8.;vec2 l=vec2(r*sin(al),r*cos(al));float lx=abs(l.x);
  if(r>.21&&r<.485){float w=.0145+.021*exp(-pow((l.y-.37)/.075,2.));float e=w-lx;
    if(e>0.){body=max(body,-.004+.020*pow(clamp(e/w,0.,1.),.42));cut=max(cut,.0055*ss(.0045,.0,abs(lx-w+.0062))*(.6+.4*cos(l.y*620.)));cut=max(cut,.0045*ss(.0035,.0,lx));cut-=.0022*ss(.6,1.,cos(l.y*230.))*step(lx,w-.010);}
    // Eight slender ones between, turned like lathe-work.
    float am=mod(a,PI/4.)-PI/8.;vec2 m=vec2(r*sin(am),r*cos(am));float mw=.0058+.0050*exp(-pow((m.y-.335)/.010,2.))+.0078*exp(-pow((m.y-.375)/.014,2.))+.0050*exp(-pow((m.y-.415)/.010,2.))+.0020*pow(.5+.5*cos(m.y*300.),3.);
    body=max(body,-.012+.95*dome(m.x,mw)*1.7*step(abs(m.x),mw)-.02*step(mw,abs(m.x)));}
  // The medallions: a plain polished face for the name, in a ring of petals and pearls.
  vec2 c=l-vec2(0.,.37);float d=length(c),ca=atan(c.x,c.y);
  if(d<.106){body=max(body,.012+.010*ss(.106,.100,d));cut=max(cut*step(.106,d),0.);cut+=.0075*petals(d,ca,.0815,.0970,40.,0.);cut+=.8*beads(d,ca,.1008,72.,.0036);cut+=.8*moulding(d,.0795,.0026);body-=.0065*ss(.0785,.075,d);}
  // The rim: pearls, a running vine of rosettes, pearls again.
  if(r>.468){float rim=ss(.468,.474,r)*ss(.592,.584,r);body=max(body,mix(-.024,.0165,rim));cut+=rim*(.95*beads(r,a,.4795,150.,.0068)+.95*beads(r,a,.5795,170.,.0072)+.9*moulding(r,.4895,.0030)+.9*moulding(r,.5690,.0032));
    float R=.5292,n=32.;float cell=2.*PI*R/n;float id=floor(a*n/(2.*PI));vec2 v=vec2((fract(a*n/(2.*PI))-.5)*cell,r-R);float s=mod(id,2.)*2.-1.;float g=length(v),ga=atan(v.x,v.y*s);
    if(abs(r-R)<.0375){body-=.0065*rim;cut+=.0085*petals(g,ga,.0075,.0300,8.,0.)+.9*dome(g,.0068)+.0075*petals(g,ga,.0010,.0165,8.,.5)*.9;cut+=.75*moulding(g,.0335,.0026);
      vec2 b=vec2(abs(v.x)-cell*.5,v.y);float k=length(b*vec2(1.,.72));cut+=.0075*ss(.0155,.0125,k)*(.6+.4*cos(k*900.))*ss(.0335,.0360,g);}}
  // The hub, open at the middle for the portrait.
  if(r<.262){float hub=ss(.262,.256,r);body=max(body,mix(-.024,.0200,hub));cut+=.95*beads(r,a,.2545,84.,.0068)+.0100*petals(r,a,.2080,.2470,40.,0.)+.0060*petals(r,a,.2080,.2380,40.,.5)*step(petals(r,a,.2080,.2470,40.,0.),.001)+1.1*moulding(r,.2020,.0062);body-=.034*ss(.1965,.1915,r);if(r<.19)cut=0.;}
  float w=worn(q*2.);float h=body+cut*w+weather(q)*mix(1.,.45,ss(.080,.07,d));
  // Old cracks, and stone lost along them.
  float cr=abs(fbm(q*3.1+11.)-.5);h-=.010*ss(.0055,.0,cr)*ss(.45,.6,fbm3(q*2.3+5.))*step(.2,r);
  o=vec4(h,ss(.0775,.0760,d),fbm(q*4.+20.),1.);}`

/** The wall it stands in: coursed blocks, which stay where they are. */
const wallMap = `${HEAD}${CHISEL}
void main(){vec2 q=(gl_FragCoord.xy/res-.5)*3.2;float r=length(q);float row=floor((q.y+.093)/.186);vec2 b=vec2(q.x/.78+.5*mod(row,2.)+.13*sin(row*7.),(q.y+.093)/.186);vec2 id=floor(b),f=fract(b);
  float e=min(min(f.x,1.-f.x)*.78,min(f.y,1.-f.y)*.186)+.0016*(fbm3(q*40.)-.5);float h=.010+.0030*(hash(id+3.)-.5)-.0075*ss(.0030,.0004,e)-.0016*ss(.010,.002,e);
  h+=.0008*(noise(vec2(q.x*8.+id.y*5.,q.y*150.+3.*noise(q*20.)))-.5)*ss(.35,.6,noise(id*3.7+q*3.));h+=weather(q);float a=atan(q.x,q.y);
  // A raised collar of stone around the wheel.
  float collar=ss(.608,.612,r)*ss(.690,.684,r);h=mix(h,.016+weather(q)+.0055*petals(r,a,.634,.676,72.,0.)*worn(q*2.)+.8*beads(r,a,.6225,190.,.0068)-.010*ss(.0035,.0,abs(fract(a*16./(2.*PI))-.5)*2.*PI*r/16.),collar);
  h=mix(-.024,h,ss(.6035,.6085,r));o=vec4(h,0.,fbm(q*2.+40.),1.);}`

const scene = `${HEAD}
uniform sampler2D wheelH; uniform sampler2D wallH; uniform vec2 rot; uniform vec3 lampA; uniform vec3 lampB; uniform float e;
float ss(float a,float b,float v){return smoothstep(a,b,v);}
vec4 stone(vec2 p,float lod){if(dot(p,p)<.3697){vec2 q=vec2(rot.x*p.x-rot.y*p.y,rot.y*p.x+rot.x*p.y);return textureLod(wheelH,q/1.28+.5,lod);}return textureLod(wallH,p/3.2+.5,max(lod-.32,0.));}
void light(float k,out vec3 col,out vec3 amb,out float wet){wet=0.;
  if(k<-.5){col=vec3(1.,.90,.78)*1.25;amb=vec3(.020,.024,.032);}
  else if(k<.5){col=vec3(1.,.47,.19)*1.95;amb=vec3(.022,.020,.040);}
  else if(k<1.5){col=vec3(1.,.80,.56)*1.75;amb=vec3(.022,.021,.024);}
  else if(k<2.5){col=vec3(.66,1.,.50)*1.6;amb=vec3(.012,.028,.018);wet=.15;}
  else if(k<3.5){col=vec3(.42,.64,1.)*1.55;amb=vec3(.010,.018,.040);wet=.35;}
  else if(k<4.5){col=vec3(.76,.46,1.)*1.6;amb=vec3(.020,.012,.042);wet=.6;}
  else if(k<5.5){col=vec3(1.,.57,.23)*1.65;amb=vec3(.016,.011,.013);}
  else if(k<6.5){col=vec3(.62,.76,1.)*1.15;amb=vec3(.010,.017,.036);wet=.45;}
  else{col=vec3(1.,.36,.17)*1.45;amb=vec3(.026,.009,.019);}}
// What the light passes through on its way to the stone.
float leafs(vec2 p,float s){vec2 g=p*s;float v=0.;for(int i=0;i<4;i++){float k=float(i);vec2 q=mat2(cos(k*1.3),sin(k*1.3),-sin(k*1.3),cos(k*1.3))*g+k*3.7+.10*vec2(sin(t*.7+k+p.y*3.),cos(t*.55+k*2.));vec2 id=floor(q),f=fract(q)-.5;float an=hash(id+k*17.)*6.28;f+=(vec2(hash(id+k),hash(id+k+9.))-.5)*.4;f=mat2(cos(an),sin(an),-sin(an),cos(an))*f;float w=.17*(1.-pow(abs(f.y)/.42,1.7));v=max(v,ss(-.10,.13,w-abs(f.x))*ss(.44,.34,abs(f.y)));}return v;}
float gobo(float k,vec2 p){
  if(k<.5){float u=dot(p,vec2(.93,-.36));float bank=.82+.30*fbm3(vec2(p.y*2.+t*.01,p.x*.6));return mix(1.35,.16,ss(-.75,.72,u))*bank;}
  if(k<1.5){float an=-.62+.05*sin(t*.05);vec2 d=vec2(sin(an),cos(an));float u=dot(p-vec2(-.02,.02),vec2(d.y,-d.x)),v=dot(p,d);float w=.23-.05*v;float shaft=ss(.030+.02*v,-.030-.02*v,abs(u)-w)+.55*ss(.02,-.02,abs(u-w-.13)-.028);return .13+1.22*clamp(shaft,0.,1.);}
  if(k<2.5){float a=leafs(p+vec2(.2,.1),3.4),b=leafs(p*1.05+4.,6.2);float gap=(1.-.80*a)*(1.-.62*b);return .07+1.35*gap*mix(.10,1.,ss(.34,.66,fbm3(p*1.35+t*.03)));}
  if(k<3.5){vec2 q=mat2(1.,-.22,.38,.95)*(p-vec2(-.06,.03));float bars=ss(.012,.034,abs(abs(q.x)-.0))*ss(.012,.034,abs(abs(q.x)-.40))*ss(.012,.034,abs(q.y-.21))*ss(.012,.034,abs(q.y+.25));float win=ss(.80,.72,abs(q.x))*ss(.70,.60,abs(q.y));float run=noise(vec2(q.x*26.+.8*noise(q*6.),q.y*2.4+t*.30));float drops=.80+.42*ss(.35,.75,run);return .13+1.12*win*bars*drops;}
  if(k<4.5){float v=0.;for(int i=0;i<3;i++){float n=float(i);vec2 c=vec2(sin(n*2.3)*.7,cos(n*1.9)*.5)*step(.5,n);float r=length(p-c);v+=sin(r*(52.+n*9.)-t*(1.7+n*.3)+1.8*noise(p*5.+n*4.+t*.12))*exp(-r*.7);}return .30+1.35*pow(ss(-.55,1.5,v),1.6);}
  if(k<5.5)return .93+.07*noise(vec2(t*3.,1.));
  if(k<6.5)return .42+.80*ss(.30,.66,fbm3(p*1.05+vec2(t*.035,t*.008)));
  return .84+.20*noise(vec2(t*4.2,3.))+.06*noise(vec2(t*11.,8.));}
float gobo2(float k,vec2 p){return k<-.5?1.:gobo(k,p);}
void main(){vec2 p=at();vec2 pp=p;float px=1./size;vec4 s=stone(p,0.);float h=s.r;p+=look*h*.35;s=stone(p,0.);h=s.r;
  float ep=max(px,.00066);vec2 g=vec2(stone(p+vec2(ep,0.),0.).r-stone(p-vec2(ep,0.),0.).r,stone(p+vec2(0.,ep),0.).r-stone(p-vec2(0.,ep),0.).r)/(2.*ep);vec3 n=normalize(vec3(-g*1.15,1.));
  vec3 cA,aA,cB,aB;float wA,wB;light(from,cA,aA,wA);light(to,cB,aB,wB);vec3 col=mix(cA,cB,e),amb=mix(aA,aB,e);float wet=mix(wA,wB,e);vec3 lamp=lampB;
  // The light itself, with the shadow every bead and petal throws.
  vec3 q=vec3(p,h);vec3 L=lamp-q;float dist=length(L);L/=dist;float fall=min(dot(lamp,lamp)/(dist*dist),1.7);float flat_=length(L.xy);vec2 dir=L.xy/max(flat_,1e-4);float rise=L.z/max(flat_,1e-4);
  float reach=min((.040-h)/rise,.26);float sh=1.;float j=hash(gl_FragCoord.xy+fract(t)*7.);if(dot(n,L)>0.)for(int i=0;i<14;i++){float u=(float(i)+.35+j)/14.;u=reach*u*u+px;float over=stone(p+dir*u,log2(1.+u*26.)).r-(h+rise*u);sh=min(sh,1.-over*(3.2/(u+.004))*.20);if(sh<=0.)break;}sh=ss(0.,1.,clamp(sh,0.,1.));
  // Light finds the hollows last.
  float a1=stone(p,2.6).r,a2=stone(p,4.4).r,a3=stone(p,5.6).r;float ao=clamp(1.-(max(a1-h,0.)*70.+max(a2-h,0.)*34.+max(a3-h,0.)*16.),.10,1.);float edge=clamp((h-a1)*150.,0.,1.);
  float gA=gobo2(from,p),gB=gobo2(to,p);float gate=mix(gA,gB,e);
  vec3 al=mix(vec3(.205,.160,.125),vec3(.365,.295,.225),ss(.28,.72,s.b))*(.80+.42*noise(p*vec2(210.,190.)));al=mix(al,al*vec3(.62,.66,.66),ss(.52,.72,fbm3(p*3.1+7.))*.65);al*=mix(.50,1.,ao);al=mix(al,al*1.42,edge*.8);al*=1.-.35*wet;float inlay=dot(p,p)<.3697?s.g:0.;al=mix(al,vec3(.020,.019,.021),inlay);wet=mix(wet,.55,inlay);
  vec3 c=al*(col*max(dot(n,L),0.)*sh*fall*gate+amb*ao*(1.15+.55*n.y));
  c+=al*col*.10*ao*fall*gate*max(dot(n,normalize(vec3(-L.xy*.6,1.))),0.);
  vec3 hv=normalize(L+vec3(-p*.25,1.));c+=col*sh*gate*fall*(pow(max(dot(n,hv),0.),mix(18.,85.,wet))*mix(.030,.34,wet));
  // The portrait stands in the hub, throwing its own shadow on the stone.
  float r=length(pp);const vec2 C=vec2(.535,.425);const float K=.545;vec2 off=pp+vec2(0.,.004)-look*.004;vec2 shade=self(off-(-dir)*min(.050/max(rise,.3),.060),K,C,4.5);vec2 me=self(off,K,C,0.);
  float in_=ss(.1945,.1925,r);float room=max(in_,step(0.,pp.y)*ss(.262,.250,r));c*=1.-.62*shade.y*ss(.27,.20,r)*ss(-.16,-.05,pp.y);c*=mix(1.,.55,in_);
  vec2 rimg=vec2(self(off+vec2(.004,0.),K,C,3.).y-self(off-vec2(.004,0.),K,C,3.).y,self(off+vec2(0.,.004),K,C,3.).y-self(off-vec2(0.,.004),K,C,3.).y);float rim=clamp(dot(-rimg,dir),0.,1.);
  vec3 tint=mix(vec3(1.),col/max(max(col.r,col.g),col.b),.42);vec3 body=me.x*me.x*tint*(.84+.16*gate)*mix(.95,1.12,ss(-.2,.2,dot(pp,dir)))+col*rim*.16*(.3+me.x);float inner=ss(.0,.022,.1935-r);body*=mix(.45,1.,mix(1.,inner,step(pp.y,.03)*ss(.04,-.03,pp.y)));
  c=mix(c,body,me.y*room);
  // Dust in the beam, then the grade.
  float dust=fbm3(pp*1.5+vec2(t*.02,-t*.012));c+=col*.012*dust*gate*(1.-me.y*room);
  c*=mix(1.,.16,ss(.34,1.12,length((pp-vec2(dir)*.10)*vec2(.86,1.))));float out_=1.-me.y*room;c*=mix(1.,.45,out_*ss(.42,.60,pp.y));c=film(c*1.30);
  c=hold(c,.16,out_*inlay);c=hold(c,.140,out_*max(ss(-.27,-.38,pp.y)*ss(.28,.42,abs(pp.x)),ss(.50,.56,pp.y)));if(mid.x/size<.75){float w=out_*names(pp,.37,vec2(.135,.056));c=hold(c*(1.-.5*w),.085,w);}if(mid.x/size<.75)c=hold(c*mix(1.,.42,out_*ss(-.40,-.62,pp.y)),.110,ss(-.52,-.60,pp.y));
  o=print(c);}`

type V3 = [number, number, number]
/** Where the light comes from for each identity, starting with rest. Far away is the sun; close by is a lamp. */
const lamps: V3[] = [
  [-3.2, 3.4, 2.6],
  [-5.6, 1.3, 1.65],
  [-2.6, 4.2, 3.1],
  [2.4, 4.6, 3.2],
  [-4.4, 2.2, 2.4],
  [1.2, 4.2, 2.5],
  [0.52, 0.34, 0.46],
  [4.4, 3.6, 2.2],
  [0.04, -0.68, 0.52],
]

export function createStone(canvas: HTMLCanvasElement, wheel: HTMLElement, turn: { current: number }, still: boolean) {
  return createStudio(canvas, wheel, turn, still, 2.4, (studio) => {
    const flat = { t: 0, res: [2048, 2048] }
    const wheelH = studio.target(2048, 2048)
    const wallH = studio.target(2048, 2048)
    studio.pass(wheelMap)(flat, wheelH)
    studio.pass(wallMap)(flat, wallH)
    const draw = studio.pass(scene)
    return (f) => {
      const e = f.x < 0.5 ? 4 * f.x ** 3 : 1 - (2 - 2 * f.x) ** 3 / 2
      const a = (f.turn * Math.PI) / 4
      const [p, q] = [lamps[f.from + 1], lamps[f.to + 1]]
      // Swing round the wheel rather than cutting across it, so the shadows sweep.
      const flatten = (v: V3) => [Math.atan2(v[1], v[0]), Math.log(Math.hypot(v[0], v[1])), Math.log(v[2])]
      const [m, w] = [flatten(p), flatten(q)]
      const by = ((((w[0] - m[0]) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI
      const [an, d, z] = [m[0] + by * e, m[1] + (w[1] - m[1]) * e, m[2] + (w[2] - m[2]) * e]
      const sway = 0.03 * Math.sin(f.time * 0.21)
      const lamp: V3 = [Math.exp(d) * Math.cos(an + sway) + f.look[0] * 0.12, Math.exp(d) * Math.sin(an + sway) + f.look[1] * 0.12, Math.exp(z)]
      draw({ ...studio.common(f), wheelH: wheelH.texture, wallH: wallH.texture, rot: [Math.cos(a), Math.sin(a)], lampA: lamp, lampB: lamp, e })
    }
  })
}
