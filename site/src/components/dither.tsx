import { useEffect, useRef } from "react"

// Ordered (Bayer 4x4) dithering of animated fields in a WebGL fragment shader, coloured with the Doom fire ramp.
// Opacity comes from the element's text colour alpha (e.g. text-foreground/40).
type Mode = "face" | "waves" | "radar" | "fire"
const PX = 2 // CSS pixels per dither cell
const MODES: Record<Mode, number> = { face: 0, waves: 1, radar: 2, fire: 3 }

const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"
const FRAG = `precision mediump float;
uniform vec2 uRes; uniform float uTime; uniform float uAlpha; uniform vec2 uMouse; uniform vec3 uBox; uniform sampler2D uTex;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float bayer2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float bayer4(vec2 a){return bayer2(.5*a)*.25+bayer2(a);}
float noise(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
vec3 pal(float i){ // Doom fire ramp
  if(i<.5)return vec3(.278,.059,.027); if(i<1.5)return vec3(.561,.153,.027); if(i<2.5)return vec3(.749,.278,.027);
  if(i<3.5)return vec3(.875,.341,.027); if(i<4.5)return vec3(.812,.529,.090); if(i<5.5)return vec3(.749,.655,.153); return vec3(.937,.937,.780);}
void main(){
  vec2 p=gl_FragCoord.xy; vec2 q=vec2(p.x,uRes.y-p.y); float t=uTime; float v=0.; bool hasMouse=uMouse.x>-1e3;
#if MODE==0
  float s=uBox.z;
  float glitch=step(.975,hash(vec2(floor(t*6.),1.)))*step(.6,hash(vec2(floor(q.y/3.),floor(t*24.))));
  q.x+=glitch*(hash(vec2(floor(q.y/3.),floor(t*24.)+3.))-.5)*14.*s;
  float base=texture2D(uTex,vec2(q.x,uRes.y-q.y)/uRes).r;
  if(base<.02)discard;
  v=base*.8;
  vec2 mid=uBox.xy+vec2(50.,54.)*s;
  vec2 look=hasMouse?clamp((uMouse-mid)/(60.*s),-1.,1.)*vec2(3.,1.5)*s:vec2(0.);
  float near=hasMouse?exp(-length(uMouse-mid)/(45.*s)):0.;
  float pulse=(.7+.3*sin(t*2.2))*(1.+near*.8);
  for(int i=0;i<2;i++){vec2 d=q-(uBox.xy+vec2(i==0?34.:66.,54.)*s+look);float r=5.*s*(1.+near*.4);v+=pulse*exp(-dot(d,d)/(r*r));}
  float sy=(mod(t*.18,1.3)-.15)*uRes.y; v+=.4*exp(-pow((q.y-sy)/2.5,2.));
  v+=.08*(hash(q+floor(t*8.))-.5);
#elif MODE==1
  vec2 w=q*.02; w+=.6*vec2(sin(w.y*1.7+t*.3),cos(w.x*1.3-t*.25));
  v=(.5+.25*sin(w.x*2.2+t*.5)+.25*sin(w.x+w.y*3.5-t*.35))*.7*(1.-abs(q.y/uRes.y-.5)*1.6);
  if(hasMouse){float d=length(q-uMouse);v+=.35*sin(d*.35-t*4.)*exp(-d*.035);}
#elif MODE==3
  float y=p.y/uRes.y;
  v=1.3*(1.-y)-.85+.6*noise(vec2(p.x*.06,p.y*.06-t*2.2))+.35*noise(vec2(p.x*.14,p.y*.14-t*3.6));
#else
  vec2 c=uRes*.5; float R=min(uRes.x,uRes.y)*.48; vec2 d=q-c; float r=length(d);
  if(r>R)discard;
  float diff=mod(mod(t*.9,6.2832)-atan(d.y,d.x)+12.5664,6.2832);
  float ring=mod(r,R/4.)<1.?.35:0.;
  float blip=step(.985,hash(floor(q/6.)))*.9*exp(-diff*.8);
  v=.75*exp(-diff*1.6)+ring+blip;
#endif
  float th=bayer4(p);
#if MODE==0
  if(v<=th*.75)discard;
#else
  if(v<=th*.35)discard;
#endif
  float lv=clamp(v,0.,1.)*6.; float idx=floor(lv)+step(th,fract(lv)); // palette dithering between neighbouring colours
  gl_FragColor=vec4(pal(idx)*uAlpha,uAlpha);
}`

// An original sentinel helm in a 100x120 box: hexagonal shell, fin, visor slit, cheek plates, mouth grille.
function drawFace(w: number, h: number) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const g = c.getContext("2d")!
  const s = Math.min(w / 100, h / 120), ox = (w - 100 * s) / 2, oy = (h - 120 * s) / 2
  g.translate(ox, oy)
  g.scale(s, s)
  const gray = (v: number) => `rgb(${v * 255},${v * 255},${v * 255})`
  const shell = g.createRadialGradient(40, 36, 4, 50, 64, 64)
  shell.addColorStop(0, gray(0.85))
  shell.addColorStop(1, gray(0.2))
  const poly = (pts: number[][], fill: string | CanvasGradient) => {
    g.fillStyle = fill
    g.beginPath()
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.closePath()
    g.fill()
  }
  poly([[50, 8], [84, 22], [90, 62], [74, 104], [50, 116], [26, 104], [10, 62], [16, 22]], shell)
  poly([[46, 2], [54, 2], [52, 36], [48, 36]], gray(0.95))
  poly([[14, 46], [86, 46], [82, 62], [18, 62]], gray(0.04))
  g.fillStyle = gray(0.12)
  g.fillRect(20, 70, 10, 24)
  g.fillRect(70, 70, 10, 24)
  for (let i = 0; i < 7; i++) {
    g.fillStyle = gray(i % 2 ? 0.08 : 0.6)
    g.fillRect(36 + i * 4, 80, 4, 18)
  }
  return { canvas: c, s, ox, oy }
}

function alpha(el: HTMLElement) {
  const c = document.createElement("canvas")
  c.width = c.height = 1
  const g = c.getContext("2d")!
  g.fillStyle = getComputedStyle(el).color
  g.fillRect(0, 0, 1, 1)
  return g.getImageData(0, 0, 1, 1).data[3] / 255
}

export function Dither({ mode, className }: { mode: Mode; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current!
    const gl = cv.getContext("webgl", { premultipliedAlpha: true, antialias: false })
    if (!gl) return // decorative: no WebGL, no background
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `#define MODE ${MODES[mode]}\n${FRAG}`))
    gl.linkProgram(prog)
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    const u = (n: string) => gl.getUniformLocation(prog, n)
    const uRes = u("uRes"), uTime = u("uTime"), uAlpha = u("uAlpha"), uMouse = u("uMouse"), uBox = u("uBox")
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, k, v)

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const t0 = performance.now()
    let raf = 0, visible = true, lost = false, mouse = [-1e4, -1e4]

    const draw = () => {
      if (lost) return
      gl.viewport(0, 0, cv.width, cv.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(uTime, still ? 4 : (performance.now() - t0) / 1000)
      gl.uniform2f(uMouse, mouse[0], mouse[1])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const resize = () => {
      cv.width = Math.max(1, Math.floor(cv.clientWidth / PX))
      cv.height = Math.max(1, Math.floor(cv.clientHeight / PX))
      gl.uniform2f(uRes, cv.width, cv.height)
      if (mode === "face") {
        const f = drawFace(cv.width, cv.height)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f.canvas)
        gl.uniform3f(uBox, f.ox, f.oy, f.s)
      }
      gl.uniform1f(uAlpha, alpha(cv))
      draw()
    }
    const loop = () => {
      if (visible) draw()
      raf = requestAnimationFrame(loop)
    }
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      mouse = [(e.clientX - r.left) / PX, (e.clientY - r.top) / PX]
    }

    const ro = new ResizeObserver(resize)
    ro.observe(cv)
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(cv)
    const onLost = (e: Event) => { e.preventDefault(); lost = true }
    cv.addEventListener("webglcontextlost", onLost)
    if (!still) {
      window.addEventListener("pointermove", onMove, { passive: true })
      raf = requestAnimationFrame(loop)
    }
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      cv.removeEventListener("webglcontextlost", onLost)
      window.removeEventListener("pointermove", onMove)
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    }
  }, [mode])

  return <canvas ref={ref} aria-hidden="true" className={className} style={{ imageRendering: "pixelated" }} />
}
