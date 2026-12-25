import { createPass, createStage, NOISE } from '@/components/zen/gl'

/** Seven walls, one behind the other, each cut by the same opening and lit only from behind. */
const fragment = `
precision highp float;
uniform vec2 res; uniform vec2 mid; uniform float size; uniform float t; uniform float turn; uniform float from; uniform float to; uniform float x; uniform vec2 look;
${NOISE}
// Every opening is drawn around a circle of radius 1, so the portrait always fits inside it.
float shape(float k,vec2 p){float ax=abs(p.x);
  if(k<-.5)return length(p)-1.04;
  if(k<.5)return max(length(p-vec2(0.,-.42))-1.52,-p.y-1.03);
  if(k<1.5){vec2 q=abs(p)-1.05;return length(max(q,0.))+min(max(q.x,q.y),0.);}
  if(k<2.5)return length(vec2(ax+.58,p.y))-1.70;
  if(k<3.5){vec2 q=abs(p)-vec2(1.05,1.40);return length(max(q,0.))+min(max(q.x,q.y),0.);}
  if(k<4.5)return length(p)-1.17-.085*sin(atan(p.x,p.y)*12.+t*.35);
  if(k<5.5)return p.y>.1?length(vec2(ax+.42,p.y-.1))-1.50:max(ax-1.08,-p.y-1.16);
  if(k<6.5){float u=ax*.846+p.y*.533-1.05,v=-p.y-1.04;float h=clamp(.5+.5*(u-v)/.80,0.,1.);float edge=mix(v,u,h)+.80*h*(1.-h);float tip=p.y-1.50;h=clamp(.5+.5*(edge-tip)/.30,0.,1.);return mix(tip,edge,h)+.30*h*(1.-h);}
  return length(vec2(ax-.42,p.y))-1.12;}
// Outer wall, inner wall, and the light itself.
void tint(float k,out vec3 a,out vec3 b,out vec3 l){
  if(k<-.5){a=vec3(.030,.030,.040);b=vec3(.16,.14,.15);l=vec3(1.,.90,.78);}
  else if(k<.5){a=vec3(.125,.012,.030);b=vec3(.90,.17,.030);l=vec3(1.,.74,.34);}
  else if(k<1.5){a=vec3(.095,.022,.012);b=vec3(.62,.22,.075);l=vec3(1.,.80,.58);}
  else if(k<2.5){a=vec3(.004,.050,.042);b=vec3(.060,.36,.115);l=vec3(.88,1.,.52);}
  else if(k<3.5){a=vec3(.012,.018,.115);b=vec3(.060,.16,.68);l=vec3(.80,.93,1.);}
  else if(k<4.5){a=vec3(.045,.008,.130);b=vec3(.44,.040,.62);l=vec3(1.,.62,.88);}
  else if(k<5.5){a=vec3(.085,.010,.022);b=vec3(.62,.105,.035);l=vec3(1.,.70,.30);}
  else if(k<6.5){a=vec3(.010,.035,.090);b=vec3(.085,.30,.50);l=vec3(.90,.98,1.);}
  else{a=vec3(.110,.008,.060);b=vec3(.80,.060,.20);l=vec3(1.,.66,.52);}}
void main(){vec2 p=(gl_FragCoord.xy-mid)/size;float px=1.4/size;vec3 a0,b0,l0,a1,b1,l1;tint(from,a0,b0,l0);tint(to,a1,b1,l1);
  float r=length(p);float w0=smoothstep(0.,.45,x);vec3 lig=mix(l0,l1,w0);float breathe=1.+.05*sin(t*.55);
  vec3 c=lig*(1.05-.55*smoothstep(.15,.33,r))*breathe;float under=1e3;
  float grain=fbm(p*vec2(9.,11.))-.5;
  for(int i=0;i<7;i++){float k=float(i)/6.;
    // The change begins at the light and travels outwards, wall by wall.
    float m=smoothstep(0.,1.,clamp((x-k*.42)/.58,0.,1.));float s=.192*pow(6.7,k);
    vec2 q=(p-look*.030*k*k)/s;float d=m>=1.?shape(to,q):m<=0.?shape(from,q):mix(shape(from,q),shape(to,q),m);d-=.035;d*=s;
    vec3 a=mix(a0,a1,m),b=mix(b0,b1,m),l=mix(l0,l1,m);
    // Light leaves the opening behind and dies away across the face of the wall.
    float e=max(d,0.);float near=exp(-e/(s*.115)),wide=exp(-e/(s*.42));float fall=pow(1.-k,1.35);
    vec3 wall=a*(.10+.34*fall)+b*wide*(.030+.30*fall)+mix(b,l,.55*fall)*near*(.035+.50*fall*fall);wall*=breathe;
    // The cut edge: a bevel lit from inside, brightest along the bottom.
    float bevel=smoothstep(.0045+.010*k,0.,d);wall+=mix(b,l,.35+.4*fall)*bevel*(.045+.55*fall*fall)*(.75-.45*q.y);
    wall*=1.+.045*grain;
    // Each wall throws a soft shadow on the one behind it.
    c=mix(c*(1.-.62*exp(-max(-d,0.)/(s*.085))*smoothstep(.0,.16,k)),wall,smoothstep(-px,px,d));}
  float lum=dot(c,vec3(.21,.72,.07));c=max(mix(vec3(lum),c,1.12),0.);c=c/(1.+.22*c);
  c=hold(c,.165,smoothstep(.355,.385,r));
  c=pow(max(c,0.),vec3(1./2.2));c=mix(vec3(.024,.043,.067),c,smoothstep(0.,.10,gl_FragCoord.y/res.y));
  gl_FragColor=vec4(c+(hash(gl_FragCoord.xy+fract(t)*60.)-.5)*.022,1.);}`

export function createRoom(canvas: HTMLCanvasElement, wheel: HTMLElement, turn: { current: number }, still: boolean) {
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
      x = Math.min(1, x + step / (next === to ? 2.2 : 0.4))
      if (x === 1 && next !== to) {
        from = to
        to = next
        x = still ? 1 : 0
      }
      for (let i = 0; i < 2; i++) eased[i] += (look[i] - eased[i]) * Math.min(1, step * 2)
      pass.set('res', f.width, f.height)
      pass.set('mid', ...f.centre)
      pass.set('size', f.size)
      pass.set('t', f.time)
      pass.set('turn', turn.current)
      pass.set('from', from)
      pass.set('to', to)
      pass.set('x', x)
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
