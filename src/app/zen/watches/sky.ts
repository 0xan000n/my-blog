import { createPass, createStage, NOISE } from '@/components/zen/gl'

/**
 * Sunlight scattered through air, marched along each line of sight: the reason the real
 * sky is blue at noon, orange at dusk and deep blue after. Rendered small, then reused by
 * both the sky and the sea that reflects it.
 */
const air = `
precision highp float;
uniform vec2 res; uniform vec3 sun; uniform float expo; uniform float haze;
const float R=6371.; const float T=6451.;
float top(vec3 p,vec3 d){float b=dot(p,d);return -b+sqrt(b*b-dot(p,p)+T*T);}
vec3 dens(vec3 p){float h=max(0.,length(p)-R);return vec3(exp(-h/8.),exp(-h/1.3),max(0.,1.-abs(h-25.)/15.));}
const vec3 BR=vec3(5.5e-3,13.0e-3,22.4e-3); const vec3 BO=vec3(.65e-3,1.9e-3,.085e-3);
void main(){
  vec2 uv=gl_FragCoord.xy/res; float az=(uv.x-.5)*2.4; float el=uv.y*uv.y*1.25+.004;
  vec3 d=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el)); vec3 o=vec3(0.,R+.02,0.);
  float bm=4.5e-3*haze; float ds=top(o,d)/28.; vec3 od=vec3(0.),sr=vec3(0.),sm=vec3(0.);
  for(int i=0;i<28;i++){vec3 p=o+d*ds*(float(i)+.5); vec3 k=dens(p)*ds; od+=k;
    float b=dot(p,sun); float q=b*b-dot(p,p)+R*R; if(b<0.&&q>0.)continue;
    float ls=top(p,sun)/8.; vec3 l=vec3(0.); for(int j=0;j<8;j++)l+=dens(p+sun*ls*(float(j)+.5))*ls;
    vec3 a=od+l; vec3 tr=exp(-(BR*a.x+bm*1.1*a.y+BO*a.z)); sr+=tr*k.x; sm+=tr*k.y;}
  float mu=dot(d,sun); float g=.78;
  float pr=.0597*(1.+mu*mu); float pm=.1194*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
  vec3 c=(sr*BR*pr+sm*bm*pm)*expo;
  gl_FragColor=vec4(pow(1.-exp(-c),vec3(1./2.2)),1.);}`

const scene = `
precision highp float;
uniform sampler2D air; uniform vec2 res; uniform vec2 mid; uniform float size; uniform float t;
uniform vec2 sunAt; uniform vec3 sunlight; uniform float night; uniform float cloud; uniform float moonlight; uniform vec3 grade;
${NOISE}
vec3 sky(vec3 d){float az=atan(d.x,d.z); float el=asin(clamp(d.y,0.,1.));
  vec3 c=pow(texture2D(air,vec2(az/2.4+.5,sqrt(max(el-.004,0.)/1.25))).rgb,vec3(2.2));
  return c+night*mix(vec3(.010,.017,.038),vec3(.0025,.005,.016),smoothstep(0.,.5,d.y));}
float star(vec2 q,float k,float cut){vec2 i=floor(q*k),f=fract(q*k)-.5;float h=hash(i);
  if(h<cut)return 0.; vec2 o=vec2(hash(i+3.1),hash(i+7.7))-.5; float b=pow((h-cut)/(1.-cut),4.);
  return exp(-dot(f-o*.7,f-o*.7)*mix(260.,60.,b))*(.18+b)*(.8+.2*sin(t*1.7+h*900.));}
float wave(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p+vec2(t*.22,t*.3)*(1.+float(i)*.35));p=mat2(1.5,1.1,-1.1,1.5)*p;a*=.52;}return v;}
void main(){
  vec2 p=(gl_FragCoord.xy-mid)/size; vec3 d=normalize(vec3(p,1.1)); vec3 c; vec2 moonAt=-sunAt;
  if(p.y>0.){
    c=sky(d);
    // Milky Way and stars, dimmed towards the horizon as real ones are.
    if(night>.02){float up=smoothstep(.0,.34,p.y); vec2 q=mat2(.82,.57,-.57,.82)*p;
      float band=exp(-pow((q.y-.18+.05*sin(q.x*3.))*4.6,2.)); float dust=fbm(q*5.+3.);
      c+=night*up*band*(.010+.045*pow(dust,2.4))*vec3(.86,.88,1.);
      c+=night*night*up*(star(p,70.,.93-band*.1)*.8+star(p+9.,38.,.965)*1.3)*vec3(.92,.95,1.);}
    vec2 q=d.xz/(d.y+.10); float n=fbm(vec2(q.x*.55+t*.006,q.y*1.15)+1.6*fbm(q*.35+4.));
    float w=smoothstep(.56-.16*cloud,.95-.12*cloud,n)*cloud*smoothstep(.0,.09,p.y);
    float near=exp(-length(p-sunAt)*2.6); vec3 lit=sunlight*(.10+1.0*near)+c*.95;
    c=mix(c,lit,w*.7);
    float r=length(p-sunAt); c+=sunlight*(.55*exp(-r*13.)+.10*exp(-r*3.4)); 
    float m=length(p-moonAt); vec2 mq=(p-moonAt)/.0175; float face=.80+.35*fbm(mq*1.5+2.)-.25*dot(mq,mq)*.3;
    c+=moonlight*(vec3(.06,.075,.11)*exp(-m*9.)); c=mix(c,vec3(.74,.75,.72)*face,moonlight*smoothstep(.0185,.0168,m));
  }else{
    float far=.10/(-d.y+.0009); vec2 w=vec2(d.x,d.z)*far*15.; float fade=1./(1.+far*.20);
    float e=.035+far*.012; float h=wave(w); vec2 g=vec2(wave(w+vec2(e,0.))-h,wave(w+vec2(0.,e))-h)/e;
    vec3 n=normalize(vec3(-g.x*.20*fade,1.,-g.y*.26*fade)); vec3 r=reflect(d,n); r.y=abs(r.y)+.05;
    float f=.02+.98*pow(1.-clamp(dot(-d,n)+.10,0.,1.),5.);
    vec3 up=sky(normalize(vec3(0.,.7,.7))); vec3 body=up*vec3(.10,.24,.27)+sunlight*vec3(.002,.012,.014);
    c=mix(body,sky(normalize(r)),f*.86);
    vec3 s=normalize(vec3(sunAt.x,max(sunAt.y,.015),1.1)); vec3 m=normalize(vec3(moonAt.x,max(moonAt.y,.015),1.1));
    float sh=pow(max(0.,dot(normalize(r),s)),190.); float mh=pow(max(0.,dot(normalize(r),m)),150.);
    c+=sunlight*(sh*1.3+pow(max(0.,dot(normalize(r),s)),18.)*.07)*smoothstep(-.10,.02,sunAt.y)+moonlight*vec3(.50,.56,.66)*mh*.55;
    c=mix(c,sky(vec3(d.x,.004,d.z)),smoothstep(-.012,0.,p.y)*.55);
  }
  c*=grade; float lum=dot(c,vec3(.21,.72,.07)); c=max(mix(vec3(lum),c,1.34),0.); c=c*(1.+c*.25)/(1.+c*.55); c=min(c,1.); c=mix(c,c*c*(3.-2.*c)*1.25,.45);
  // The sky is exposed so white reads on it everywhere except right beside the sun.
  float beside=length(p-sunAt); c=hold(c,.145,p.y>0.?1.-exp(-pow(beside/.075,1.6)):smoothstep(.48,.62,length(p)));
  c=hold(c,p.y>0.?.15:.10,behindWords(p));
  // The disc itself, painted last so no grade can tint it.
  c=mix(c,mix(vec3(1.,.80,.46),vec3(1.,.97,.90),smoothstep(-.02,.20,sunAt.y)),smoothstep(.0215,.0195,beside)*step(0.,p.y)*smoothstep(-.03,0.,sunAt.y));
  // Quieten the ring where the words sit, and the corners.
  float ring=exp(-pow((length(p)-.42)*6.5,2.)); c*=1.-.20*ring; c*=1.-.34*smoothstep(.45,1.25,length(p*vec2(.8,1.)));
  c=pow(max(c,0.),vec3(1./2.2)); float foot=smoothstep(.0,.17,gl_FragCoord.y/res.y);
  c=mix(vec3(.022,.045,.068),c,foot); c+=(hash(gl_FragCoord.xy+fract(t)*60.)-.5)*.022;
  gl_FragColor=vec4(c,1.);}`

/** One row per identity, clockwise from noon. Values between rows are blended. */
interface Light {
  expo: number
  haze: number
  cloud: number
  night: number
  sunlight: [number, number, number]
  grade: [number, number, number]
}
const day: Light[] = [
  { expo: 5.6, haze: 0.35, cloud: 0.4, night: 0, sunlight: [0.86, 0.85, 0.8], grade: [0.62, 0.86, 1.12] },
  { expo: 5, haze: 1.3, cloud: 0.7, night: 0, sunlight: [0.86, 0.6, 0.3], grade: [1.08, 0.86, 0.66] },
  { expo: 17, haze: 1.5, cloud: 1, night: 0, sunlight: [1.0, 0.34, 0.1], grade: [1.12, 0.78, 0.84] },
  { expo: 900, haze: 1, cloud: 0.35, night: 0.75, sunlight: [0.1, 0.05, 0.08], grade: [0.9, 0.9, 1.1] },
  { expo: 0, haze: 1, cloud: 0.12, night: 1.35, sunlight: [0, 0, 0], grade: [1, 1, 1] },
  { expo: 500, haze: 0.6, cloud: 0.2, night: 1, sunlight: [0.04, 0.05, 0.08], grade: [0.75, 1.0, 1.05] },
  { expo: 17, haze: 0.7, cloud: 0.8, night: 0.05, sunlight: [1.0, 0.5, 0.36], grade: [0.98, 0.84, 1.14] },
  { expo: 4.8, haze: 1.5, cloud: 0.5, night: 0, sunlight: [0.78, 0.72, 0.58], grade: [0.72, 0.94, 0.98] },
]
const ORBIT = 0.285

/** Height of the sun in degrees. It lingers near the horizon, where the light is best. */
function height(turn: number) {
  const c = Math.cos((turn * Math.PI) / 4)
  return c > 0 ? 1.6 + 60 * c ** 2.6 : 1.6 - 42 * (-c) ** 4.2
}

export function createSky(canvas: HTMLCanvasElement, wheel: HTMLElement, start: number, still: boolean) {
  let from = start
  let to = start
  let began = -1e5
  const now = () => {
    const x = still ? 1 : Math.min(1, (performance.now() - began) / 2000)
    return from + (to - from) * (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2)
  }
  const stage = createStage(canvas, wheel, still, (gl) => {
    const W = 192
    const H = 128
    const pass = { air: createPass(gl, air), scene: createPass(gl, scene) }
    if (!pass.air || !pass.scene) return null
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v)
    const buffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    let drawn = NaN

    return (frame) => {
      const turn = now()
      const row = ((turn % 8) + 8) % 8
      const a = day[Math.floor(row)]
      const b = day[(Math.floor(row) + 1) % 8]
      const k = row % 1
      const mix = (x: number, y: number) => x + (y - x) * k
      const mix3 = (x: number[], y: number[]) => x.map((v, i) => mix(v, y[i]))
      const angle = (turn * Math.PI) / 4
      const [x, y] = [ORBIT * Math.sin(angle), ORBIT * Math.cos(angle)]
      const up = (height(turn) * Math.PI) / 180
      if (drawn !== turn) {
        drawn = turn
        const az = Math.atan(x / 1.1)
        pass.air!.set('res', W, H)
        pass.air!.set('sun', Math.sin(az) * Math.cos(up), Math.sin(up), Math.cos(az) * Math.cos(up))
        // Exposure is blended the way eyes and cameras adapt: in stops.
        pass.air!.set('expo', Math.exp(mix(Math.log(a.expo + 0.01), Math.log(b.expo + 0.01))))
        pass.air!.set('haze', mix(a.haze, b.haze))
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
        gl.viewport(0, 0, W, H)
        pass.air!.draw()
      }
      const s = pass.scene!
      s.set('res', frame.width, frame.height)
      s.set('mid', ...frame.centre)
      s.set('size', frame.size)
      s.set('t', frame.time)
      s.set('sunAt', x, y)
      s.set('sunlight', ...mix3(a.sunlight, b.sunlight))
      s.set('grade', ...mix3(a.grade, b.grade))
      s.set('night', mix(a.night, b.night))
      s.set('cloud', mix(a.cloud, b.cloud))
      s.set('moonlight', Math.min(1, Math.max(0, (-0.5 - (up * 180) / Math.PI) / 5)))
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, frame.width, frame.height)
      s.draw()
    }
  })
  if (!stage) return null
  return {
    /** Carries the sun to this hour the shorter way round, from wherever it is now. */
    show(hour: number) {
      const here = now()
      from = here
      to = here + ((((hour - here) % 8) + 12) % 8) - 4
      began = performance.now()
      stage.refresh()
    },
    stop: stage.stop,
  }
}
