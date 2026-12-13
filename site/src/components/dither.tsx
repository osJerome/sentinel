import { useEffect, useRef } from "react"

// Ordered (Bayer 4x4) dithering of animated fields on a low-res canvas, drawn in the element's text colour.
// ponytail: CPU per-pixel loop at 1/3 resolution and ~30 fps; move to a WebGL shader if it ever shows in profiles.
type Mode = "face" | "waves" | "radar"
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
const PX = 3

const hash = (x: number, y: number, k: number) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}

// An original sentinel helm in a 100x120 box: hexagonal shell, fin, visor slit, cheek plates, mouth grille.
function drawFace(w: number, h: number) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const g = c.getContext("2d")!
  const s = Math.min(w / 100, h / 120)
  const ox = (w - 100 * s) / 2
  const oy = (h - 120 * s) / 2
  g.translate(ox, oy)
  g.scale(s, s)
  const gray = (v: number) => `rgb(${v * 255},${v * 255},${v * 255})`
  const shell = g.createRadialGradient(40, 36, 4, 50, 64, 64)
  shell.addColorStop(0, gray(0.85))
  shell.addColorStop(1, gray(0.2))
  g.fillStyle = shell
  g.beginPath()
  ;[[50, 8], [84, 22], [90, 62], [74, 104], [50, 116], [26, 104], [10, 62], [16, 22]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.closePath()
  g.fill()
  g.fillStyle = gray(0.95)
  g.beginPath()
  g.moveTo(46, 2); g.lineTo(54, 2); g.lineTo(52, 36); g.lineTo(48, 36)
  g.closePath()
  g.fill()
  g.fillStyle = gray(0.04)
  g.beginPath()
  g.moveTo(14, 46); g.lineTo(86, 46); g.lineTo(82, 62); g.lineTo(18, 62)
  g.closePath()
  g.fill()
  g.fillStyle = gray(0.12)
  g.fillRect(20, 70, 10, 24)
  g.fillRect(70, 70, 10, 24)
  for (let i = 0; i < 7; i++) {
    g.fillStyle = gray(i % 2 ? 0.08 : 0.6)
    g.fillRect(36 + i * 4, 80, 4, 18)
  }
  return { data: g.getImageData(0, 0, w, h).data, s, ox, oy }
}

function rgba(el: HTMLElement) {
  const c = document.createElement("canvas")
  c.width = c.height = 1
  const g = c.getContext("2d")!
  g.fillStyle = getComputedStyle(el).color
  g.fillRect(0, 0, 1, 1)
  return g.getImageData(0, 0, 1, 1).data
}

export function Dither({ mode, className }: { mode: Mode; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current!
    const ctx = cv.getContext("2d")!
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    let w = 1, h = 1, img = ctx.createImageData(1, 1), col = rgba(cv)
    let face: ReturnType<typeof drawFace> | null = null
    let raf = 0, last = 0, visible = true

    const field = (x: number, y: number, t: number) => {
      if (mode === "face" && face) {
        const base = face.data[(y * w + x) * 4] / 255
        if (base < 0.02) return 0
        let v = base * 0.8
        for (const ex of [34, 66]) {
          const dx = x - (face.ox + ex * face.s), dy = y - (face.oy + 54 * face.s), r = 5 * face.s
          v += (0.7 + 0.3 * Math.sin(t * 2.2)) * Math.exp(-(dx * dx + dy * dy) / (r * r))
        }
        const sy = (((t * 0.18) % 1.3) - 0.15) * h
        v += 0.4 * Math.exp(-(((y - sy) / 2.5) ** 2))
        return v + 0.08 * (hash(x, y, Math.floor(t * 8)) - 0.5)
      }
      if (mode === "waves") {
        const v = 0.5 + 0.25 * Math.sin(x * 0.045 + t * 0.5) + 0.25 * Math.sin(x * 0.02 + y * 0.08 - t * 0.35)
        return v * 0.7 * (1 - Math.abs(y / h - 0.5) * 1.6)
      }
      const cx = w * 0.5, cy = h * 0.5, R = Math.min(w, h) * 0.48
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy)
      if (r > R) return 0
      const diff = (((t * 0.9) % (2 * Math.PI)) - Math.atan2(dy, dx) + 4 * Math.PI) % (2 * Math.PI)
      const ring = r % (R / 4) < 1 ? 0.35 : 0
      const blip = hash(Math.floor(x / 6), Math.floor(y / 6), 7) > 0.985 ? 0.9 * Math.exp(-diff * 0.8) : 0
      return 0.75 * Math.exp(-diff * 1.6) + ring + blip
    }

    const paint = (t: number) => {
      const d = img.data
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4
          d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]
          d[i + 3] = field(x, y, t) > BAYER[(y & 3) * 4 + (x & 3)] ? col[3] : 0
        }
      ctx.putImageData(img, 0, 0)
    }

    const resize = () => {
      w = Math.max(1, Math.floor(cv.clientWidth / PX))
      h = Math.max(1, Math.floor(cv.clientHeight / PX))
      cv.width = w
      cv.height = h
      img = ctx.createImageData(w, h)
      col = rgba(cv)
      face = mode === "face" ? drawFace(w, h) : null
      paint(last / 1000)
    }

    const loop = (now: number) => {
      if (visible && now - last >= 33) { last = now; paint(now / 1000) }
      raf = requestAnimationFrame(loop)
    }

    const ro = new ResizeObserver(resize)
    ro.observe(cv)
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(cv)
    const theme = new MutationObserver(() => { col = rgba(cv); paint(last / 1000) })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    if (!still) raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); theme.disconnect() }
  }, [mode])

  return <canvas ref={ref} aria-hidden="true" className={className} style={{ imageRendering: "pixelated" }} />
}
