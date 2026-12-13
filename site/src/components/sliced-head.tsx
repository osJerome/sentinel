import { useEffect, useRef } from "react"

// A marble head (The Met, CC0) cut into three drifting slices, printed with a different dither per slice
// in green, gunmetal and silver inks, with the green plate out of register, uneven ink and a dithered glow.
const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"
const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uLook; uniform sampler2D uTex; uniform float uAspect;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float bayer2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float bayer4(vec2 a){return bayer2(.5*a)*.25+bayer2(a);}
float bayer8(vec2 a){return bayer4(.5*a)*.25+bayer2(a);}
float fbm(vec2 x){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(x);x=x*2.03+1.7;a*=.5;}return v;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}

vec4 rect(){ // head placement: xy origin, zw size, in pixels
  bool wide=uRes.x>=1024.; // below this the page stacks: head on top, text under it (matches the lg: padding in App.tsx)
  float h=wide?uRes.y*1.02:min(uRes.x*.9,420.); float w=h*uAspect;
  vec2 c=wide?vec2(uRes.x*.72,uRes.y*.47):vec2(uRes.x*.5,uRes.y-12.-h*.5);
  return vec4(c-vec2(w,h)*.5,w,h);
}
float cut(float i,float v){ // jagged slice boundaries in head u
  return i<.5?.37+.025*sin(v*23.)+.015*sin(v*61.+1.):.64+.02*sin(v*17.+2.)+.018*sin(v*47.);
}
// x: luminance, y: coverage, z: slice id, w: cut-edge
vec4 head(vec2 px){
  vec4 r=rect(); float breathe=1.+.35*sin(uTime*.35);
  for(int k=0;k<3;k++){
    float s=k==0?1.:(k==1?0.:2.); // draw order: middle slice in front
    vec2 off=(s==0.?vec2(-.055,.012):(s==2.?vec2(.065,-.018):vec2(0.)))*breathe+uLook*(s==1.?.012:(s==0.?.028:.04));
    float scale=s==1.?1.03:1.;
    vec2 uv=((px-r.xy)/r.zw-.5)/scale+.5-off;
    if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)continue;
    float lo=s==0.?-1.:cut(0.,uv.y), hi=s==2.?2.:cut(1.,uv.y);
    if(uv.x<lo||uv.x>hi)continue;
    vec4 t=texture2D(uTex,uv);
    if(t.a<.5)continue;
    float edge=min(uv.x-lo,hi-uv.x);
    return vec4(t.r*(s==1.?1.05:(s==0.?.92:.85)),t.a,s,edge);
  }
  return vec4(0.);
}
float glow(vec2 px){ // soft coverage around the silhouette
  float g=0.;
  for(int i=0;i<10;i++){float a=float(i)*.628;g+=head(px+vec2(cos(a),sin(a))*22.).y;}
  return g/10.;
}
float level(vec4 h,vec2 p,float th){
  float L=pow(clamp(h.x,0.,1.),1.35);
  if(h.w<.012)L=.68; // cut face: the thickness of the stone
  float lv=L*3.; return floor(lv)+step(th,fract(lv));
}
void main(){
  vec2 p=gl_FragCoord.xy;
  float ink=noise(p/90.)*.18-.09; // uneven ink density, fixed to the page so it never flickers
  vec4 h=head(p);
  float th;
  if(h.z<.5)th=bayer4(floor(p/2.));                                   // left slice: coarse Bayer
  else if(h.z<1.5)th=bayer8(p);                                       // middle slice: fine 8x8 Bayer
  else {vec2 q=rot(.6)*p/4.;vec2 f=fract(q)-.5;th=length(f)*1.35;}   // right slice: halftone dots
  th=clamp(th+ink,0.,1.);
  vec3 col=vec3(0.); float on=0.;
  if(h.y>.5){
    float lv=level(h,p,th);
    vec4 hg=head(p+vec2(2.,-1.5)); // green plate, out of register
    float lg=hg.y>.5?level(hg,p,th):0.;
    if(lv>=3.){col=vec3(.89,.91,.9);on=1.;}
    else if(lv>=2.){col=vec3(.56,.6,.6);on=1.;}
    else if(lg>=1.){col=vec3(.18,.5,.29);on=1.;}
  } else {
    float g=glow(p), b=bayer4(floor(p/2.));
    vec4 r=rect(); float d=length((p-(r.xy+r.zw*.5))/uRes.y);
    if(g>.01&&g*.85>b+.06){col=vec3(.3,.85,.5);on=1.;}                     // dithered glow
    else {
      // drifting smoke: a soft fbm field, so the dither shows as gradients and wisps instead of an even grid
      float smoke=smoothstep(.42,.78,fbm(p/150.+vec2(uTime*.018,uTime*.007)));
      float fog=smoke*.62*exp(-d*.9);
      if(fog>bayer8(floor(p/2.))){col=mix(vec3(.1,.22,.15),vec3(.24,.44,.31),fog);on=1.;}
    }
  }
  if(on<.5)discard;
  gl_FragColor=vec4(col,1.);
}`

export function SlicedHead({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current!
    const gl = cv.getContext("webgl", { antialias: false })
    if (!gl) return // decorative: no WebGL, no picture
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
    const loc = (n: string) => gl.getUniformLocation(prog, n)
    const uRes = loc("uRes"), uTime = loc("uTime"), uLook = loc("uLook")

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const t0 = performance.now()
    let raf = 0, visible = true, lost = false, ready = false, target = [0, 0], look = [0, 0]

    const draw = () => {
      if (lost || !ready) return
      look = look.map((v, i) => v + (target[i] - v) * 0.06)
      gl.viewport(0, 0, cv.width, cv.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(uTime, still ? 3 : (performance.now() - t0) / 1000)
      gl.uniform2f(uLook, look[0], look[1])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const img = new Image()
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D, k, v)
      gl.uniform1i(loc("uTex"), 0)
      gl.uniform1f(loc("uAspect"), img.width / img.height)
      ready = true
      draw()
    }
    img.src = `${import.meta.env.BASE_URL}head.png`

    const resize = () => {
      // ponytail: one shader pixel per CSS pixel, so the print grain stays visible on any screen
      cv.width = Math.max(1, cv.clientWidth)
      cv.height = Math.max(1, cv.clientHeight)
      gl.uniform2f(uRes, cv.width, cv.height)
      draw()
    }
    const loop = () => {
      if (visible) draw()
      raf = requestAnimationFrame(loop)
    }
    const onMove = (e: PointerEvent) => {
      target = [(e.clientX / innerWidth - 0.5) * 2, (0.5 - e.clientY / innerHeight) * 2]
    }
    const onLost = (e: Event) => { e.preventDefault(); lost = true }

    const ro = new ResizeObserver(resize)
    ro.observe(cv)
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(cv)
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
  }, [])

  return <canvas ref={ref} aria-hidden="true" className={className} style={{ imageRendering: "pixelated" }} />
}
