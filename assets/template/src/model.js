import * as T from 'three'
import { makeGround, outline } from './ground.js'
import { places, byId, roads } from './places.js'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
const pi = Math.PI
const stone = '#fbf8ee',
  grey = '#c9d3d7',
  metal = '#738599',
  clay = '#d38361',
  blue = '#4885a7'
const boxGeo = new T.BoxGeometry(),
  ball = new T.DodecahedronGeometry(1),
  shrub = new T.IcosahedronGeometry(1),
  pine = new T.ConeGeometry(1, 1, 7),
  tube = new T.CylinderGeometry(1, 1, 1, 14)
const canvasTexture = (cv) => {
  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
function glass() {
  const make = (night) => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 512
    const c = cv.getContext('2d')
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const x = i * 64,
          y = j * 64
        if (night) {
          c.fillStyle = ['#ffc16b', '#517ba0', '#040914', '#ffe9aa', '#091323'][(i * 3 + j * 7 + i * j) % 5]
          c.fillRect(x + 4, y + 5, 55, 42)
          continue
        }
        c.fillStyle = '#ecede6'
        c.fillRect(x, y, 64, 64)
        c.fillStyle = '#8e9fa7'
        c.fillRect(x + 3, y + 3, 58, 47)
        const g = c.createLinearGradient(0, y, 0, y + 45)
        g.addColorStop(0, '#29475a')
        g.addColorStop(1, ['#688ead', '#83acc2', '#a1bdc9', '#769eb3'][(i * 147 + j * 6 + i * j) % 4])
        c.fillStyle = g
        c.fillRect(x + 4, y + 5, 56, 43)
        c.fillStyle = '#cadbe0'
        c.fillRect(x + 31, y + 5, 1.8, 43)
        c.fillRect(x + 4, y + 18, 56, 1.4)
        c.fillStyle = '#fff'
        c.fillRect(x, y + 51, 64, 6)
        c.fillStyle = '#b2bec6'
        c.fillRect(x, y + 60, 64, 3)
      }
    const tex = canvasTexture(cv)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    return tex
  }
  return new T.MeshLambertMaterial({
    map: make(false),
    emissiveMap: make(true),
    emissive: 0xffffff,
    emissiveIntensity: 0,
    side: T.DoubleSide,
  })
}
export function campus(scene) {
  let seed = 637
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const { cv, c, rect, circle, local, scale } = makeGround(rand)
  const meshes = new Map(),
    groups = {},
    bounds = [],
    solid = new T.MeshLambertMaterial(),
    lit = new T.MeshBasicMaterial(),
    glassmat = glass()
  const groupsFor = (k) => groups[k] ?? (groups[k] = new T.Group())
  const obj = new T.Object3D()
  let layer = 'buildings'
  function instance(geo, x, y, z, w, h, d, color, angle = 0, mat = solid) {
    const key = geo.id + '-' + layer + '-' + mat.id
    if (!meshes.has(key)) meshes.set(key, { geo, mat, layer, list: [] })
    obj.position.set(x, y, z)
    obj.rotation.set(0, -angle, 0)
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    meshes.get(key).list.push([obj.matrix.clone(), color])
  }
  const box = (...args) => instance(boxGeo, ...args)
  function hit(id, x, z, w, d, h, a = 0) {
    const mesh = new T.Mesh(boxGeo, solid)
    mesh.scale.set(w, h, d)
    mesh.position.set(x, h / 2, z)
    mesh.rotation.y = -a
    mesh.updateMatrixWorld()
    mesh.userData.place = byId[id]
    mesh.userData.layer = layer
    bounds.push(mesh)
  }
  const walls = { pos: [], uv: [] }
  function face(x, z, w, h, a, base, bays, levels) {
    const dx = (Math.cos(a) * w) / 2,
      dz = (Math.sin(a) * w) / 2
    const verts = [
      [x - dx, base, z - dz],
      [x + dx, base, z + dz],
      [x + dx, base + h, z + dz],
      [x - dx, base + h, z - dz],
    ]
    const coords = [
      [0, 0],
      [bays / 8, 0],
      [bays / 8, levels / 8],
      [0, levels / 8],
    ]
    for (const i of [0, 1, 2, 0, 2, 3]) {
      walls.pos.push(...verts[i])
      walls.uv.push(...coords[i])
    }
  }
  function block(id, x, z, w, d, levels, opt = {}) {
    const { a = 0, accent = blue, base = 0, step = 5.6, kind = 'hall', trim = true, plain = false } = opt
    const H = levels * step,
      h = base + H,
      S = Math.sin(a),
      C = Math.cos(a),
      dorm = kind === 'dorm',
      apt = kind === 'flat'
    const at = (u, v) => [x + C * u - S * v, z + S * u + C * v]
    function b(u, v, y, l, m, t, color) {
      const [X, Z] = at(u, v)
      box(X, y, Z, l, t, m, color, a)
    }
    if (!base)
      local(x, z, a, () => {
        rect(0, 0, w + 12, d + 11, '#dce0d8')
        for (let j = 6; j > 0; j--) rect(0, 0, w + j * 2, d + j * 2, '#2e444218')
        rect(0, 0, w, d, '#455048')
      })
    if (id) hit(id, x, z, w, d, h + 1, a)
    b(0, 0, base + H / 2, w, d, H, stone)
    b(0, 0, base + 0.95, w + 1, d + 1, 1.9, metal)
    for (let side of [-1, 1]) {
      face(
        ...at(0, side * (d / 2 + 0.11)),
        w - 2.8,
        H - 2,
        a,
        base + 1.7,
        Math.round((w - 2.8) / (apt ? 4.1 : dorm ? 4.6 : 5.4)),
        levels,
      )
      if (d > 13) {
        face(
          ...at(side * (w / 2 + 0.11), 0),
          d * 0.52,
          H - 3,
          a + pi / 2,
          base + 2,
          Math.round(d / 9),
          levels,
        )
        b(side * (w / 2 + 0.25), d * 0.32, base + H / 2, 0.6, d * 0.12, H, accent)
      }
      if (!plain) {
        const count = Math.max(2, Math.round(w / (dorm ? 16 : 20)))
        for (let j = 0; j <= count; j++) {
          const u = (j / count - 0.5) * (w - 2)
          b(
            u,
            side * (d / 2 + 0.28),
            base + H / 2,
            dorm ? 1.8 : 1.1,
            1.05,
            H,
            j % 2 === 0 && dorm ? accent : stone,
          )
        }
        if (dorm || apt)
          for (let j = 1; j < levels; j++)
            b(
              0,
              side * (d / 2 + 0.65),
              base + j * step + 0.7,
              w + 1,
              1.9,
              0.68,
              j % 3 === 0 ? '#f2eee3' : grey,
            )
        if (w > 44)
          for (const k of apt || dorm ? [-0.25, 0.25] : [0]) {
            b(k * w, side * (d / 2 + 0.8), base + H / 2, 5.2, 2, H + 2, accent)
            b(k * w, side * (d / 2 + 1.89), base + H * 0.51, 3.1, 0.33, H * 0.86, '#4c7390')
          }
      }
    }
    b(0, 0, h - 0.05, w + 1, d + 1, 1.2, '#fbfbf5')
    b(0, 0, h + 0.68, w + 0.2, d + 0.2, 0.42, apt ? '#bac6ce' : dorm ? '#c4bcb3' : '#bdcbd2')
    for (const s of [-1, 1]) {
      b(0, (s * d) / 2, h + 1.15, w + 1, 0.9, 1.4, stone)
      b((s * w) / 2, 0, h + 1.15, 0.85, d + 1, 1.4, stone)
    }
    if (trim) {
      for (const u of w >= 70 ? [-w * 0.31, w * 0.31] : [0]) {
        b(u, -d * 0.18, h + 2, Math.min(10, w * 0.25), d * 0.46, 3.2, grey)
        b(u, -d * 0.18, h + 3.8, Math.min(11, w * 0.25 + 1), d * 0.46 + 1, 0.56, '#f5f4ed')
        b(u - 2, -d * 0.18, h + 4.4, 3, 2, 1, metal)
      }
      if (w >= 36) {
        b(0, d * 0.5 + 2, base + 5, 12, 6, 1.1, stone)
        b(0, d * 0.5 + 1.1, base + 2.3, 8, 2.4, 4.6, '#37576a')
        if (!base)
          for (let j = 0; j < 3; j++) b(0, d * 0.5 + 2.1 + j, 1 - j * 0.32, 12 + 2 * j, 2, 0.42, grey)
        if (!dorm) for (let i = 0; i < 4; i++) b(4 * i - 6, 0, h + 1.2, 3.5, d * 0.49, 0.9, '#748fa4')
      }
    }
  }
  // Footprints and hit volumes always use the same normalized coordinates.
  for (const p of places) {
    const { id, x, z, w, d, a, kind, accent } = p
    if (kind === 'building') {
      for (const part of p.parts) {
        block(id, part.x, part.z, part.w, part.d, part.floors, {
          a: part.a,
          accent,
          kind: p.type === 'life' ? 'dorm' : 'hall',
        })
      }
    } else {
      hit(id, x, z, w, d, kind === 'gate' ? 18 : 2, a)
      const localBox = (u, y, v, l, h, t, color) => {
        box(
          x + Math.cos(a) * u - Math.sin(a) * v,
          y,
          z + Math.sin(a) * u + Math.cos(a) * v,
          l,
          h,
          t,
          color,
          a,
        )
      }
      if (kind === 'gate') {
        for (const side of [-1, 1]) {
          localBox(side * w * 0.4, 7, 0, w * 0.09, 14, d, stone)
          localBox(side * w * 0.4, 7, d * 0.51, w * 0.045, 14, 1, accent)
        }
        localBox(0, 15, 0, w, 3, d, accent)
        localBox(0, 17, 0, w + 2, 1, d + 2, stone)
      }
      if (kind === 'stadium') {
        for (let k = 0; k < 4; k++)
          localBox(-w * 0.49 - k * 2, 1 + k, 0, 3, 2 + k * 2, d * 0.51, k % 2 ? stone : accent)
        for (const s of [-1, 1]) {
          for (const u of [-1, 1]) localBox(u * w * 0.062, 2, s * d * 0.285, 1, 4, 1, stone)
          localBox(0, 4, s * d * 0.285, w * 0.13, 1, 1, stone)
        }
      }
    }
  }
  layer = 'nature'
  const plant = c.getImageData(0, 0, cv.width, cv.height).data
  const green = (x, z) => {
    const i = (Math.round((z - 160) * scale) * cv.width + Math.round((x - 20) * scale)) * 4
    return plant[i] === 173 && plant[i + 1] === 209 && plant[i + 2] === 135
  }
  const occupied = new Set()
  function tree(x, z, r, forced = false) {
    if (!forced) {
      if (
        !green(x, z) ||
        !green(x + r * 0.7, z) ||
        !green(x - r * 0.7, z) ||
        !green(x, z + r * 0.7) ||
        !green(x, z - r * 0.7)
      )
        return
    }
    const key = Math.round(x / 6) + ',' + Math.round(z / 6)
    if (occupied.has(key)) return
    occupied.add(key)
    const v = rand(),
      height = r * (1.55 + rand() * 0.32)
    const color = [
      '#42945c',
      '#669d3f',
      '#94b941',
      '#78b64c',
      '#247850',
      '#84ad3d',
      '#458a3d',
      '#9ebe55',
      '#569a59',
      '#abc444',
    ][Math.floor(rand() * 10)]
    circle(x, z, r * 1.22, '#1b512521')
    circle(x, z, r * 0.88, '#26472932')
    if (r > 3.5) box(x, r * 0.61, z, 1, 1.27 * r, 1, '#725943')
    if (v < 0.23) {
      instance(pine, x, height, z, r * 0.82, 2.95 * r, r * 0.82, '#2f8050')
      instance(
        pine,
        x,
        height + r * 0.81,
        z,
        r * 0.61,
        2.28 * r,
        r * 0.61,
        v < 0.12 ? '#47995e' : '#438550',
      )
    } else {
      instance(
        v < 0.68 ? ball : shrub,
        x,
        height * 0.86,
        z,
        r,
        r * (v < 0.52 ? 1.23 : 0.92),
        0.93 * r,
        color,
        rand() * pi,
      )
      if (r > 5.3 && v > 0.42)
        instance(shrub, x + r * 0.5, height * 0.76, z - r * 0.43, r * 0.71, r * 0.96, r * 0.73, color)
    }
  }
  for (let i = 0; i < 3200; i++) tree(42 + rand() * 1156, 182 + rand() * 1156, 2.8 + 4.6 * rand())
  // Lamps at regular intervals along the main road
  layer = 'lights'
  const street = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  const glowLayer = new T.Group()
  const torch = document.createElement('canvas')
  torch.width = torch.height = 64
  const lightCtx = torch.getContext('2d'),
    halo = lightCtx.createRadialGradient(32, 32, 0, 32, 32, 32)
  halo.addColorStop(0, '#fffde7')
  halo.addColorStop(0.14, '#ffdd8cb5')
  halo.addColorStop(0.5, '#ffb64843')
  halo.addColorStop(1, '#ffad3900')
  lightCtx.fillStyle = halo
  lightCtx.fillRect(0, 0, 64, 64)
  const glow = new T.SpriteMaterial({
    map: canvasTexture(torch),
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  glowLayer.visible = false
  groupsFor('lights').add(glowLayer)
  street.setAttribute('d', roads.map((r) => r.path).join(' '))
  for (let t = 8; t < street.getTotalLength(); t += 48) {
    const pt = street.getPointAtLength(t),
      next = street.getPointAtLength(t + 1)
    const x = pt.x - (next.y - pt.y) * 10,
      z = pt.y + (next.x - pt.x) * 10
    if (Math.hypot(x - pt.x, z - pt.y) > 14) continue
    box(x, 4, z, 0.55, 8, 0.55, '#455260')
    instance(ball, x, 8.8, z, 1.1, 1.1, 1.1, '#fffce2', 0, lit)
    const sprite = new T.Sprite(glow)
    sprite.position.set(x, 8.9, z)
    sprite.scale.setScalar(30)
    glowLayer.add(sprite)
  }
  for (const { geo, mat, layer, list } of meshes.values()) {
    const mesh = new T.InstancedMesh(geo, mat, list.length)
    list.forEach(([mx, col], i) => {
      mesh.setMatrixAt(i, mx)
      mesh.setColorAt(i, new T.Color(col))
    })
    mesh.castShadow = mat === solid
    mesh.receiveShadow = true
    groupsFor(layer).add(mesh)
  }
  const wallGeo = new T.BufferGeometry()
  wallGeo.setAttribute('position', new T.Float32BufferAttribute(walls.pos, 3))
  wallGeo.setAttribute('uv', new T.Float32BufferAttribute(walls.uv, 2))
  wallGeo.computeVertexNormals()
  const curtain = new T.Mesh(wallGeo, glassmat)
  curtain.receiveShadow = true
  groupsFor('nature')
  groupsFor('buildings').add(curtain)
  for (const group of Object.values(groups)) scene.add(group)
  const shape = SVGLoader.createShapes(
    new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg"><path d="' + outline + '"/></svg>')
      .paths[0],
  )[0]
  const groundGeo = new T.ShapeGeometry(shape, 18)
  const uv = groundGeo.attributes.uv,
    position = groundGeo.attributes.position
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (position.getX(i) - 20) / 1200, 1 - (position.getY(i) - 160) / 1200)
  groundGeo.rotateX(pi / 2)
  const ground = new T.Mesh(
    groundGeo,
    new T.MeshLambertMaterial({ map: canvasTexture(cv), side: T.DoubleSide }),
  )
  ground.receiveShadow = true
  scene.add(ground)
  function platform(y, h, color, bevel) {
    const geo = new T.ExtrudeGeometry(shape, {
      depth: h,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: 1,
      bevelSegments: 2,
      curveSegments: 18,
    })
    const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ color }))
    mesh.rotation.x = pi / 2
    mesh.position.y = y
    scene.add(mesh)
  }
  platform(-1.3, 11, '#e6f0f5', 2)
  platform(-13.6, 4, '#a9c7da', 1.5)
  const shadow = document.createElement('canvas')
  shadow.width = shadow.height = 1024
  const ctx = shadow.getContext('2d')
  ctx.scale(0.71, 0.71)
  ctx.translate(104, -48)
  ctx.fillStyle = '#3f7091'
  ctx.shadowColor = '#20486e'
  ctx.shadowBlur = 34
  ctx.shadowOffsetY = 9
  ctx.fill(new Path2D(outline))
  const floor = new T.Mesh(
    new T.PlaneGeometry(1442, 1442),
    new T.MeshBasicMaterial({
      map: canvasTexture(shadow),
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  )
  floor.rotation.x = -pi / 2
  floor.position.set(617, -22, 769)
  scene.add(floor)
  return {
    groups,
    bounds,
    ground,
    night(on) {
      glowLayer.visible = on
      glassmat.emissiveIntensity = on ? 0.96 : 0
      lit.color.set(on ? 0xffdf88 : 0xffffff)
    },
  }
}
