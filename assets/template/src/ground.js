import { outline, places, roads } from './places.js'
export { outline }
export function makeGround(rand) {
  const cv = document.createElement('canvas'),
    scale = 3
  cv.width = cv.height = 1200 * scale
  const c = cv.getContext('2d', { willReadFrequently: true })
  c.scale(scale, scale)
  c.translate(-20, -160)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  function line(d, color, width, dash = []) {
    c.strokeStyle = color
    c.lineWidth = width
    c.setLineDash(dash)
    c.stroke(typeof d === 'string' ? new Path2D(d) : d)
    c.setLineDash([])
  }
  function fill(d, color) {
    c.fillStyle = color
    c.fill(typeof d === 'string' ? new Path2D(d) : d)
  }
  function rect(x, z, w, h, color) {
    c.fillStyle = color
    c.fillRect(x - w / 2, z - h / 2, w, h)
  }
  function circle(x, z, r, color) {
    c.beginPath()
    c.arc(x, z, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  function local(x, z, angle, fn) {
    c.save()
    c.translate(x, z)
    c.rotate(angle)
    fn()
    c.restore()
  }
  function rounded(x, z, w, h, r, col) {
    const p = new Path2D()
    p.roundRect(x - w / 2, z - h / 2, w, h, r)
    fill(p, col)
    return p
  }
  fill(outline, '#add187')
  line(outline, '#f8f5e6', 28)
  line(outline, '#b6c4c3', 17)
  for (const { path } of roads) {
    line(path, '#f6eedc', 22)
    line(path, '#a2adb1', 15)
    line(path, '#fffef2', 1.2, [6, 6])
  }
  for (const p of places) {
    const { kind, x, z, w, d, a } = p
    local(x, z, a, () => {
      if (kind === 'plaza') {
        rounded(0, 0, w, d, 4, '#edc69e')
        for (let i = 0; i < 5; i++)
          line(new Path2D('M' + -w / 2 + ' ' + d * (i / 5 - 0.5) + ' l' + w + ' 0'), '#ffe3c8', 1)
        circle(0, 0, Math.min(w, d) * 0.31, '#fff1d6')
        circle(0, 0, Math.min(w, d) * 0.25, '#e8b783')
      }
      if (kind === 'lake') {
        const path = new Path2D()
        path.ellipse(0, 0, w / 2, d / 2, 0, 0, 2 * Math.PI)
        line(path, '#fff0c9', 14)
        line(path, '#7bc5b3', 6)
        const g = c.createLinearGradient(0, -d / 2, 0, d / 2)
        g.addColorStop(0, '#7fdcdd')
        g.addColorStop(1, '#40aec2')
        fill(path, g)
        for (let k = 0; k < 80; k++) {
          const u = rand() - 0.5,
            v = rand() - 0.5
          if (u * u + v * v < 0.19) rect(u * w, v * d, rand() * 8, 0.7, '#ffffff65')
        }
      }
      if (kind === 'garden') {
        const path = new Path2D()
        path.ellipse(0, 0, w * 0.4, d * 0.4, 0, 0, 2 * Math.PI)
        line(path, '#f8debd', 7)
      }
      if (kind === 'stadium') {
        rounded(0, 0, w + 10, d + 10, Math.min(w, d) / 2, '#eee8d0')
        rounded(0, 0, w, d, Math.min(w, d) / 2, '#d56b51')
        for (let i = 1; i < 7; i++) {
          const r = i * Math.min(w, d) * 0.019
          const track = new Path2D()
          track.roundRect(-w / 2 + r, -d / 2 + r, w - 2 * r, d - 2 * r, Math.min(w, d) / 2 - r)
          line(track, '#ffd0ae', 0.72)
        }
        rounded(0, 0, w * 0.74, d * 0.83, w * 0.37, '#78af64')
        for (let i = -4; i <= 4; i += 2) rect(0, i * d * 0.062, w * 0.6, d * 0.062, '#87bb68')
        c.strokeStyle = 'white'
        c.lineWidth = 1.2
        c.strokeRect(-w * 0.3, -d * 0.285, w * 0.6, d * 0.57)
        for (const s of [-1, 1]) c.strokeRect(-w * 0.16, s * d * 0.285, w * 0.32, -s * d * 0.088)
        rect(0, 0, w * 0.6, 1, 'white')
        const mid = new Path2D()
        mid.arc(0, 0, w * 0.078, 0, 2 * Math.PI)
        line(mid, '#fff', 1)
      }
    })
  }
  return { cv, c, rect, circle, local, scale }
}
