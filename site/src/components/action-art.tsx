import { useEffect, useRef } from "react"

// One dithered scene per action. A single hidden WebGL canvas draws every card (browsers cap live contexts),
// each card copies the result into its own 2D canvas. Only cards on screen are drawn.
const VERBS = ["spot", "sweep", "hunt", "watch", "scout", "trace", "alert", "guard", "prove", "secure", "mode", "help", "verify"]
const PX = 2

const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"
const FRAG = `precision mediump float;
uniform vec2 uRes; uniform float uTime; uniform int uMode;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float bayer2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float bayer4(vec2 a){return bayer2(.5*a)*.25+bayer2(a);}
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
float fill(float d){return 1.-smoothstep(0.,.02,d);}
float line(float d,float w){return 1.-smoothstep(w,w+.02,abs(d));}
float glow(float d,float k){return exp(-max(d,0.)*k);}

float scene(vec2 p,float t){
  float r=length(p), a=atan(p.y,p.x), v=0.;
  if(uMode==0){ // spot: an eye throwing volumetric light
    vec2 g=vec2(sin(t*.7)*.16,sin(t*1.1)*.06);
    float lid=max(length(p-vec2(0.,-.62))-.95,length(p-vec2(0.,.62))-.95);
    float rays=noise(vec2(a*7.+t*.5,t*.3))*noise(vec2(a*17.-t*.8,3.));
    v=rays*1.6*glow(r-.3,1.6)*(1.-fill(lid));
    float ir=length(p-g);
    v+=fill(lid)*(.16+fill(ir-.27)*(.45+.25*sin(atan(p.y-g.y,p.x-g.x)*14.))-fill(ir-.12)*.8+fill(length(p-g-vec2(.06,.06))-.04));
    v+=line(lid,.015);
  } else if(uMode==1){ // sweep: radar
    float d=mod(t*1.4-a,6.2832);
    v=fill(r-.9)*(.7*exp(-d*1.5)+line(mod(r,.3)-.15,.006)*.3+line(p.x,.006)*.2+line(p.y,.006)*.2)+line(r-.9,.012);
    for(int i=0;i<4;i++){float f=float(i); vec2 b=vec2(cos(f*2.4+1.),sin(f*2.4+1.))*(.3+.15*f);
      v+=fill(length(p-b)-.045)*exp(-mod(t*1.4-atan(b.y,b.x),6.2832)*.7);}
  } else if(uMode==2){ // hunt: a glass moves over the code until it catches the bug
    float k=sin(t*.7)*.5+.5; vec2 c=vec2(mix(-.95,.35,k),.12+sin(t*1.4)*.12);
    float inside=fill(length(p-c)-.4);
    for(int i=0;i<6;i++){float f=float(i); float y=.7-f*.28; float x0=-1.3+mod(f*.37,.5); float w=.7+mod(f*.83,1.1);
      v+=fill(box(p-vec2(x0+w*.5,y),vec2(w*.5,.035)))*(.14+inside*.5);}
    vec2 bug=vec2(.3,.14); vec2 q=p-bug; float found=inside*exp(-length(c-bug)*3.);
    float legs=min(min(seg(q,vec2(-.16,.1),vec2(.16,-.1)),seg(q,vec2(-.16,-.1),vec2(.16,.1))),seg(q,vec2(-.18,0.),vec2(.18,0.)));
    v+=(fill(length(q*vec2(1.3,1.))-.11)+line(legs,.012))*(.25+found*1.6)+found*glow(length(q)-.12,7.)*.6;
    v+=line(length(p-c)-.43,.03)+line(seg(p,c+vec2(.31,-.31),c+vec2(.62,-.62)),.05);
  } else if(uMode==3){ // watch: a hand revisits each known point
    float h=mod(t*.9,6.2832);
    v=line(r-.68,.008)*.35+line(seg(p,vec2(0.),vec2(cos(-h+1.5708),sin(-h+1.5708))*.62),.014);
    for(int i=0;i<8;i++){float f=float(i)*.7854; vec2 b=vec2(sin(f),cos(f))*.68;
      float since=mod(h-f,6.2832); v+=fill(length(p-b)-.09)*(.22+.85*exp(-since*.9));}
    v+=fill(r-.07);
  } else if(uMode==4){ // scout: a globe seen from outside, with an orbiting probe
    float R=.62; if(r<R){float z=sqrt(R*R-r*r); float lon=atan(p.x,z)+t*.5; float lat=asin(p.y/R);
      v=.12+.35*max(dot(vec3(p/R,z/R),normalize(vec3(-.6,.5,.6))),0.)+line(sin(lon*5.),.12)*.45+line(sin(lat*6.),.12)*.35;}
    v+=line(r-R,.012);
    float e=length(p*vec2(1.,2.6)*mat2(.94,-.34,.34,.94)); v+=line(e-1.05,.014)*.35;
    vec2 o=vec2(cos(t)*1.05,sin(t)*.4)*mat2(.94,.34,-.34,.94); v+=fill(length(p-o)-.06)+glow(length(p-o),12.)*.5;
  } else if(uMode==5){ // trace: walking the history back to the change that broke it
    v=line(seg(p,vec2(-1.3,-.25),vec2(1.3,-.25)),.012)*.6;
    v+=line(seg(p,vec2(-.7,-.25),vec2(-.35,.3)),.012)*.6+line(seg(p,vec2(-.35,.3),vec2(.35,.3)),.012)*.6+line(seg(p,vec2(.35,.3),vec2(.7,-.25)),.012)*.6;
    float x=1.3-mod(t*.8,2.6);
    for(int i=0;i<6;i++){float f=float(i); vec2 n=vec2(-1.1+f*.44,-.25); v+=fill(length(p-n)-.075)*(.35+.6*exp(-abs(n.x-x)*5.));}
    v+=glow(length(p-vec2(x,-.25))-.05,9.)*.8;
    vec2 bad=vec2(-.22,-.25); float near=exp(-abs(bad.x-x)*3.); v+=line(length(p-bad)-.16-.05*sin(t*6.),.014)*near*1.5;
  } else if(uMode==6){ // alert: a beacon
    vec2 q=p-vec2(0.,-.05);
    float beam=pow(max(cos(atan(q.y,q.x)*2.-t*3.),0.),10.)*glow(length(q)-.2,1.4)*step(0.,q.y+.35);
    float dome=max(min(length(q)-.3,box(q+vec2(0.,.18),vec2(.3,.18))),-q.y-.36);
    v=beam*.8+fill(dome)*(.6+.35*sin(t*6.))+fill(box(p+vec2(0.,.5),vec2(.46,.08)))*.45;
    float ring=mod(t*.7,1.); v+=line(length(q)-.35-ring*.9,.014)*(1.-ring)*.7;
  } else if(uMode==7){ // guard: a sentinel on duty with spear and shield
    float sway=sin(t*1.2)*.015;
    vec2 q=p-vec2(sway,0.);
    float cloak=max(abs(q.x)-(.2+(.3-q.y)*.22+.03*sin(q.y*9.+t*2.)),max(q.y-.3,-q.y-.82));
    float helm=min(length((q-vec2(0.,.5))*vec2(1.,.92))-.17,box(q-vec2(0.,.4),vec2(.17,.09)));
    float shoulders=box(q-vec2(0.,.22),vec2(.27,.06))-.04;
    float crest=max(box(q-vec2(0.,.71),vec2(.025,.08)),-1.);
    v=glow(length(p-vec2(0.,.15))-.35,3.5)*.22+fill(cloak)*(.28+.2*smoothstep(.3,-.3,q.x))+fill(min(helm,shoulders))*.75+fill(crest)*.6;
    v-=fill(box(q-vec2(0.,.47),vec2(.12,.022)))*.8;
    v+=fill(box(q-vec2(.06*sin(t*1.5),.47),vec2(.025,.016)))*1.2;
    v+=fill(box(p-vec2(.52,-.04),vec2(.017,.8)))*.7+fill(abs(p.x-.52)*2.6+abs(p.y-.86)-.14);
    vec2 s=q-vec2(-.34,-.14); float sh=max(length(s-vec2(.2,0.))-.4,length(s+vec2(.2,0.))-.4);
    v=mix(v,.42+.3*smoothstep(.3,-.3,s.y)+line(s.x,.012)*.4,fill(sh)); v+=line(sh,.014)*.6;
    v+=line(p.y+.84,.008)*.5;
  } else if(uMode==8){ // prove: the sight closes on the flaw until it locks
    float k=fract(t*.4); float lock=smoothstep(.55,.7,k);
    float R=mix(.85,.34,smoothstep(0.,.65,k));
    v=line(r-R,.016)+line(p.x,.008)*step(R-.12,r)*step(r,R+.18)+line(p.y,.008)*step(R-.12,r)*step(r,R+.18);
    v+=fill(r-.08)*(.5+.5*lock)+lock*glow(r-.1,4.)*(1.-smoothstep(.85,1.,k))*.8;
    v+=lock*line(min(seg(p,vec2(.5,-.4),vec2(.62,-.52)),seg(p,vec2(.62,-.52),vec2(.9,-.18))),.022);
  } else if(uMode==9){ // secure: the shackle drops and the lock holds
    float k=fract(t*.45); float up=.2*(1.-smoothstep(.15,.4,k))+.2*smoothstep(.85,1.,k);
    vec2 q=p-vec2(0.,.1+up);
    float sh=max(abs(length(q)-.3)-.06,-q.y); sh=min(sh,box(vec2(abs(q.x)-.3,q.y+.1),vec2(.06,.12)));
    float body=box(p-vec2(0.,-.3),vec2(.42,.3))-.05;
    v=fill(sh)*.8+fill(body)*(.45+.35*smoothstep(-.6,.0,p.y));
    v-=fill(min(length(p-vec2(0.,-.24))-.08,box(p-vec2(0.,-.37),vec2(.03,.1))))*.8;
    float shut=smoothstep(.38,.45,k)*(1.-smoothstep(.6,.9,k)); v+=shut*glow(body,5.)*.6;
  } else if(uMode==10){ // mode: a dial with three settings
    float k=mod(floor(t*.7),3.); float prev=mod(k+2.,3.); float m=mix(prev,k,smoothstep(0.,.25,fract(t*.7)));
    float ang=2.3562-m*.7854;
    vec2 q=p-vec2(0.,-.28);
    v=line(length(q)-.5,.02)*.45*step(0.,q.y)+fill(length(q)-.13)*.8;
    v+=line(seg(q,vec2(0.),vec2(cos(ang),sin(ang))*.6),.03);
    for(int i=0;i<3;i++){float g=2.3562-float(i)*.7854; vec2 b=vec2(cos(g),sin(g))*.82; float on=1.-clamp(abs(float(i)-m),0.,1.);
      v+=fill(length(q-b)-.09)*(.22+on*.85)+glow(length(q-b)-.09,8.)*on*.4;}
  } else if(uMode==12){ // verify: a test run ticks down a browser window
    float frame=box(p,vec2(1.05,.72));
    v=line(frame,.014)+line(box(p-vec2(0.,.52),vec2(1.05,.001)),.008)*.7;
    for(int i=0;i<3;i++) v+=fill(length(p-vec2(-.9+float(i)*.14,.62))-.04)*.7;
    float k=mod(t*1.1,5.);
    for(int i=0;i<4;i++){float f=float(i); float y=.28-f*.27; float done=step(f+1.,k); float running=step(f,k)*(1.-done);
      vec2 q=p-vec2(-.78,y);
      v+=line(box(q,vec2(.075)),.008)*.6;
      v+=done*line(min(seg(q,vec2(-.05,0.),vec2(-.012,-.04)),seg(q,vec2(-.012,-.04),vec2(.06,.05))),.014);
      float w=.55+mod(f*.41,.7); float x=p.x+.55;
      v+=fill(box(vec2(x-w*.5,p.y-y),vec2(w*.5,.032)))*(.16+done*.45+running*(.3+.5*exp(-abs(x-fract(k)*w)*9.)));
    }
  } else { // help: a question mark with a slow orbit
    vec2 q=p-vec2(0.,.22); float an=atan(q.y,q.x);
    float hook=abs(length(q)-.3); if(an<-1.5708||an>2.9) hook=1.;
    float d=min(hook,seg(p,vec2(0.,-.08),vec2(0.,-.3)));
    v=fill(d-.07)*.9+fill(length(p-vec2(0.,-.56))-.08)*.9+glow(d-.07,7.)*.25;
    for(int i=0;i<3;i++){float f=t*.8+float(i)*2.094; v+=fill(length(p-vec2(cos(f)*.95,sin(f)*.6))-.04)*.6;}
  }
  return v;
}

void main(){
  vec2 p=(gl_FragCoord.xy*2.-uRes)/uRes.y;
  float v=scene(p,uTime);
  float th=bayer4(gl_FragCoord.xy);
  if(v<=th*.45+.03)discard;
  float lv=clamp(v,0.,1.)*3.; float idx=floor(lv)+step(th,fract(lv));
  vec3 col=idx<1.5?vec3(.13,.34,.22):(idx<2.5?vec3(.2,.68,.42):vec3(.87,.93,.9));
  gl_FragColor=vec4(col,1.);
}`

type Card = { el: HTMLCanvasElement; mode: number; visible: boolean }
const cards = new Set<Card>()
let draw: ((c: Card, t: number) => void) | null = null
let raf = 0

function setup() {
  const cv = document.createElement("canvas")
  const gl = cv.getContext("webgl", { antialias: false, preserveDrawingBuffer: true })
  if (!gl) return null // decorative: no WebGL, no pictures
  const prog = gl.createProgram()!
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
    gl.attachShader(prog, s)
  }
  gl.bindAttribLocation(prog, 0, "a")
  gl.linkProgram(prog)
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const uRes = gl.getUniformLocation(prog, "uRes"), uTime = gl.getUniformLocation(prog, "uTime"), uMode = gl.getUniformLocation(prog, "uMode")
  return (c: Card, t: number) => {
    const w = Math.max(1, Math.floor(c.el.clientWidth / PX)), h = Math.max(1, Math.floor(c.el.clientHeight / PX))
    if (c.el.width !== w || c.el.height !== h) { c.el.width = w; c.el.height = h }
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(uRes, w, h)
    gl.uniform1f(uTime, t)
    gl.uniform1i(uMode, c.mode)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    const ctx = c.el.getContext("2d")!
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(cv, 0, 0)
  }
}

let last = 0
function loop(now: number) {
  raf = cards.size ? requestAnimationFrame(loop) : 0
  if (now - last < 33) return // ~30 fps is enough for these
  last = now
  for (const c of cards) if (c.visible) draw!(c, now / 1000)
}

export function ActionArt({ verb, className }: { verb: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    draw ??= setup()
    if (!draw) return
    const card: Card = { el: ref.current!, mode: VERBS.indexOf(verb), visible: false }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const io = new IntersectionObserver(([e]) => {
      card.visible = e.isIntersecting
      if (still && card.visible) draw!(card, 2.6) // one still frame
    })
    io.observe(card.el)
    if (!still) {
      cards.add(card)
      if (!raf) raf = requestAnimationFrame(loop)
    }
    return () => { io.disconnect(); cards.delete(card) }
  }, [verb])

  return <canvas ref={ref} aria-hidden="true" className={className} style={{ imageRendering: "pixelated" }} />
}
