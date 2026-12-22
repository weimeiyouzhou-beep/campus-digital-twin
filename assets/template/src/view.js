import * as T from 'three'
import { campus } from './model.js'
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
const PI = Math.PI
export function makeView(canvas, events) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 5400)
  const sky = new T.HemisphereLight(0xf1f7ff, 0xc8deff, 1.82)
  const sun = new T.DirectionalLight(0xfff4de, 2.52)
  sun.position.set(-285, 940, 930)
  sun.target.position.set(615, 0, 759)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -847, right: 847, top: 847, bottom: -847, near: 280, far: 2100 })
  sun.shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize, 4096))
  sun.shadow.normalBias = 0.39
  sun.shadow.bias = -0.00019
  renderer.shadowMap.needsUpdate = true
  scene.add(sun, sun.target, sky)
  const model = campus(scene),
    vec = new T.Vector3(),
    ray = new T.Raycaster()
  const home = { x: 620, z: 760, h: 0, yaw: -0.5, pitch: 0.558, zoom: 1 }
  let pose = { ...home },
    tween,
    rotate = false,
    stamp = 0,
    scale,
    w,
    h,
    cx,
    cy,
    nominal,
    raf = 0
  const highlight = new T.Group()
  scene.add(highlight)
  const tint = new T.MeshBasicMaterial({
    color: 0x288aff,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  })
  const edge = new T.LineBasicMaterial({ color: 0x067aff, transparent: true, opacity: 0.8 })
  const wire = new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1))
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  function select(id) {
    highlight.clear()
    for (const b of model.bounds)
      if (b.userData.place.id === id && b.userData.place.kind === 'building') {
        const mesh = new T.Mesh(b.geometry, tint)
        mesh.position.copy(b.position)
        mesh.rotation.copy(b.rotation)
        mesh.scale.copy(b.scale).addScalar(1.3)
        mesh.add(new T.LineSegments(wire, edge))
        highlight.add(mesh)
      }
    invalidate()
  }
  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    renderer.setPixelRatio(Math.min(2, Math.max(1.28, devicePixelRatio), Math.sqrt(3800000 / (w * h))))
    renderer.setSize(w, h, false)
    const phone = matchMedia('(max-width:720px) and (min-height:541px)').matches
    const inset = phone ? 0 : document.querySelector('#panel').getBoundingClientRect().right
    const side = w > 900 ? 103 : 74
    const old = { ...home },
      avail = h - (h < 450 ? 92 : 150)
    nominal = Math.min(Math.max(w - inset - side - 18, w * 0.34) / 1414, avail / 669)
    cx = (w + inset + 18 - side) * 0.5 + nominal * 36
    cy = h / 2 - (h < 450 ? 20 : 36)
    home.yaw = -0.5
    home.pitch = Math.asin(clamp((avail / nominal - 14) / 1522, 0.426, 0.69))
    if (phone) {
      home.yaw = -0.18
      home.pitch = 1.02
      nominal = Math.min((w - 24) / 1260, (h - 152) / 1100)
      cx = w * 0.515
      cy = h * (document.querySelector('#panel').classList.contains('details') ? 0.268 : 0.427)
    }
    for (const key of ['yaw', 'pitch']) {
      if (Math.abs(pose[key] - old[key]) < 0.001) pose[key] = home[key]
      if (tween && Math.abs(tween.to[key] - old[key]) < 0.001) tween.to[key] = home[key]
    }
    invalidate()
  }
  function render() {
    const { x, z, yaw, pitch, zoom } = pose
    const k = Math.sin(pitch)
    scale = nominal * zoom
    camera.left = -cx / scale
    camera.right = (w - cx) / scale
    camera.top = cy / scale
    camera.bottom = (cy - h) / scale
    camera.position.set(
      x + Math.sin(yaw) * Math.cos(pitch) * 2300,
      pose.h + 2300 * k,
      z + Math.cos(yaw) * Math.cos(pitch) * 2300,
    )
    camera.lookAt(x, pose.h, z)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    renderer.render(scene, camera)
    events.render(pose, project, scale, w, h)
  }
  function project(p) {
    vec.set(p.x, p.y, p.z).project(camera)
    return [((vec.x + 1) * w) / 2, ((1 - vec.y) * h) / 2]
  }
  function frame(time) {
    raf = 0
    if (tween) {
      if (!tween.start) tween.start = time
      const t = clamp((time - tween.start) / tween.ms, 0, 1),
        f = t * t * (3 - 2 * t)
      for (const key in pose) pose[key] = tween.from[key] + (tween.to[key] - tween.from[key]) * f
      if (t >= 1) tween = null
    } else if (rotate) pose.yaw += Math.min(70, time - stamp) * 0.000085
    stamp = time
    render()
    if (rotate || tween) invalidate()
  }
  function invalidate() {
    if (!raf) raf = requestAnimationFrame(frame)
  }
  function fly(to, ms = 700) {
    const dest = { ...pose, ...to }
    dest.yaw = pose.yaw + Math.atan2(Math.sin(dest.yaw - pose.yaw), Math.cos(dest.yaw - pose.yaw))
    if (reduced() || !ms) {
      pose = dest
      tween = null
    } else tween = { to: dest, from: { ...pose }, ms }
    invalidate()
  }
  function flat() {
    return Math.abs(pose.pitch - PI / 2) < 0.002
  }
  function overview(top = false, ms) {
    const zoom = top
      ? Math.max(
          0.3,
          Math.min((2 * Math.min(cy - 12, h - cy - 95)) / 1180, (w <= 720 ? w - 20 : w - 355) / 1160) /
            nominal,
        )
      : 1
    fly({ ...home, ...(top ? { pitch: PI / 2 - 0.0001, yaw: 0, zoom } : {}) }, ms)
  }
  function focus(p, ms = 840) {
    const aim = Math.min((w < 720 ? w * 0.84 : w - 380) / 280, (h * 0.62) / 185)
    fly(
      {
        x: p.x,
        z: p.z,
        h: p.y * 0.28,
        yaw: p.yaw ?? -0.5,
        pitch: p.type === 'park' || p.type === 'sport' ? 0.78 : 0.48,
        zoom: clamp(aim / (nominal * Math.max(0.68, Math.max(p.w, p.d) / 220)), 1.1, 8),
      },
      ms,
    )
  }
  function spin(value) {
    rotate = value
    if (value && flat()) fly({ pitch: 0.59 }, 480)
    events.spin(value)
    invalidate()
  }
  function interrupt() {
    tween = null
    if (rotate) spin(false)
    events.interact()
  }
  function pan(dx, dy) {
    const c = Math.cos(pose.yaw),
      s = Math.sin(pose.yaw)
    dy /= Math.sin(pose.pitch)
    pose.x = clamp(pose.x - (c * dx + s * dy) / scale, 5, 1210)
    pose.z = clamp(pose.z - (-s * dx + c * dy) / scale, 170, 1360)
    invalidate()
  }
  function zoomBy(k, px = cx, py = cy) {
    interrupt()
    const z = clamp(pose.zoom * k, 0.33, 10),
      ratio = z / pose.zoom
    pan((px - cx) * (1 - 1 / ratio), (py - cy) * (1 - 1 / ratio))
    pose.zoom = z
    invalidate()
  }
  function orbit(dx, dy) {
    pose.yaw -= dx * 0.006
    pose.pitch = clamp(pose.pitch + dy * 0.005, 0.14, PI / 2 - 0.0001)
    invalidate()
  }
  const fingers = new Map()
  let pressed, moved
  const pos = (e) => [e.clientX, e.clientY - canvas.getBoundingClientRect().top]
  function pick(e) {
    const [x, y] = pos(e)
    ray.setFromCamera({ x: (2 * x) / w - 1, y: 1 - (2 * y) / h }, camera)
    return ray.intersectObjects(model.bounds, false)[0]?.object.userData.place
  }
  canvas.onpointerdown = (e) => {
    interrupt()
    canvas.setPointerCapture(e.pointerId)
    const p = pos(e)
    fingers.set(e.pointerId, p)
    if (fingers.size === 1) {
      pressed = { start: p, pan: e.button !== 0 || e.shiftKey || flat() }
      moved = false
    } else moved = true
  }
  canvas.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) {
      if (e.pointerType === 'mouse') canvas.style.cursor = pick(e) ? 'pointer' : 'grab'
      return
    }
    const p = pos(e),
      prev = fingers.get(e.pointerId)
    if (Math.hypot(p[0] - pressed.start[0], p[1] - pressed.start[1]) > 4) moved = true
    if (!moved) return
    const dx = p[0] - prev[0],
      dy = p[1] - prev[1]
    canvas.style.cursor = 'grabbing'
    if (fingers.size === 2) {
      const q = [...fingers.values()].find((v) => v !== prev)
      const dist = (a) => Math.max(5, Math.hypot(q[0] - a[0], q[1] - a[1]))
      zoomBy(dist(p) / dist(prev), (q[0] + p[0]) / 2, (q[1] + p[1]) / 2)
      pan(dx / 2, dy / 2)
    } else if (pressed.pan) pan(dx, dy)
    else orbit(dx, dy)
    fingers.set(e.pointerId, p)
  }
  canvas.onpointerup = (e) => {
    if (fingers.has(e.pointerId) && !moved && e.button === 0) events.pick(pick(e))
    fingers.delete(e.pointerId)
    canvas.style.cursor = 'grab'
  }
  canvas.onpointercancel = (e) => fingers.delete(e.pointerId)
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoomBy(Math.exp(-clamp(e.deltaY, -160, 160) * 0.00165), ...pos(e))
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  new ResizeObserver(resize).observe(canvas)
  resize()
  return {
    resize,
    focus,
    spin,
    overview,
    zoomBy,
    select,
    flat,
    invalidate,
    north: () => fly({ yaw: 0 }, 450),
    tilt: (dx, dy) => {
      interrupt()
      orbit(dx, dy)
    },
    layer(key, on) {
      model.groups[key].visible = on
      renderer.shadowMap.needsUpdate = true
      invalidate()
    },
    night(on) {
      model.night(on)
      sky.color.set(on ? 0x698cd7 : 0xf1f7ff)
      sky.intensity = on ? 0.96 : 1.82
      sun.color.set(on ? 0xa5c6ff : 0xfff4de)
      sun.intensity = on ? 0.84 : 2.52
      invalidate()
    },
  }
}
