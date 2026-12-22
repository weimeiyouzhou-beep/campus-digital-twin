import { readFileSync, realpathSync } from 'node:fs'
import { resolve, dirname, basename, extname } from 'node:path'
import assert from 'node:assert/strict'

const types = ['study', 'office', 'life', 'sport', 'park', 'gate']
const kinds = ['building', 'stadium', 'plaza', 'garden', 'gate', 'lake']
const icons = [
  'book',
  'waves',
  'food',
  'point',
  'ship',
  'school',
  'landmark',
  'bed',
  'ball',
  'trees',
  'gate',
  'bike',
  'campus',
]
const colors = ['#3073d9', '#875abb', '#bf713f', '#0f9279', '#4b9a50', '#447e97']
function text(v, field) {
  assert(
    typeof v === 'string' && v.trim() && !/[<>"\u0000-\u001f]/u.test(v),
    field + ' 需要纯文本，避免尖括号、双引号或控制字符',
  )
  return v
}
function number(v, field, min = -1e6, max = 1e6) {
  assert(Number.isFinite(v) && v >= min && v <= max, field + ' 超出范围 ' + min + ' ~ ' + max)
  return v
}
function website(v) {
  text(v, '来源地址')
  const u = new URL(v)
  assert(['https:', 'http:'].includes(u.protocol) && !u.username && !u.password, '来源必须是公开网页地址')
  return u.href
}
const idPattern = /^[a-z][a-z0-9_-]{0,48}$/
const identifier = (v) => {
  assert(idPattern.test(text(v, 'id')) && !Object.hasOwn(Object.prototype, v), 'id 格式错误 ' + v)
  return v
}
const svg = (s) => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64')
const logo = svg(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect fill="#2369ed" width="64" height="64"/><path fill="white" d="M8 26 32 14 56 26 32 37Z M17 34 32 41 47 34V45L32 52 17 45Z M51 31h3v14h-3z"/></svg>',
)
const json = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
function media(name) {
  assert(
    text(name, '媒体文件') === basename(name) && /^[\p{L}\p{N}_.-]+\.(?:jpe?g|webp|png)$/iu.test(name),
    '媒体文件应直接放在 media 下',
  )
  const path = realpathSync(resolve('media', name))
  assert(dirname(path) === realpathSync('media'), '媒体必须位于 media 下')
  const b = readFileSync(path)
  const format = extname(name).slice(1).toLowerCase().replace(/^jpg$/, 'jpeg')
  const magic =
    b[0] === 255 && b[1] === 216
      ? 'jpeg'
      : b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
        ? 'png'
        : b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP'
          ? 'webp'
          : ''
  assert(magic === format && b.length > 16, '请检查图片格式 ' + name)
  return 'data:image/' + format + ';base64,' + b.toString('base64')
}
function map(site, focus) {
  const frame = focus ? '0 0 880 495' : '0 0 1100 1100'
  const tx = focus ? 440 - focus.x * 0.65 : 550 - 620
  const ty = focus ? 247.5 - focus.z * 0.65 : 550 - 760
  const scale = focus ? 0.65 : 1
  const draw = (p, s) =>
    '<g transform="translate(' +
    p.x +
    ' ' +
    p.z +
    ') rotate(' +
    (p.a * 180) / Math.PI +
    ')" fill="' +
    s +
    '">' +
    (['garden', 'lake'].includes(p.kind)
      ? '<ellipse rx="' + p.w / 2 + '" ry="' + p.d / 2 + '"/>'
      : '<rect x="' +
        -p.w / 2 +
        '" y="' +
        -p.d / 2 +
        '" width="' +
        p.w +
        '" height="' +
        p.d +
        '" rx="' +
        (p.kind === 'stadium' ? Math.min(p.w, p.d) * 0.48 : 4) +
        '"/>') +
    '</g>'
  const buildings = site.places
    .map((p) =>
      (p.parts || [p])
        .map((b) =>
          draw(
            b,
            p.kind === 'lake'
              ? '#69c6ed'
              : p.kind === 'garden'
                ? '#7dbe72'
                : p.kind === 'stadium'
                  ? '#e48b63'
                  : p.kind === 'plaza'
                    ? '#e8c28f'
                    : '#7a93a8',
          ),
        )
        .join(''),
    )
    .join('')
  const body =
    '<path d="' +
    site.outline +
    '" fill="#cfe5bc" stroke="#a6c3b5" stroke-width="5"/>' +
    site.roads
      .map(
        (r) =>
          '<path d="' + r.path + '" fill="none" stroke="#fff" stroke-linejoin="round" stroke-width="20"/>',
      )
      .join('') +
    buildings
  const marker = focus
    ? '<circle cx="440" cy="247.5" fill="#2273ef22" r="45" stroke="white" stroke-width="5"/><circle cx="440" cy="247.5" r="18" fill="#1566ea" stroke="white" stroke-width="6"/>'
    : site.places
        .map(
          (p) =>
            '<text x="' +
            p.x +
            '" y="' +
            (p.z + 6) +
            '" text-anchor="middle" font-size="20" fill="#163a54" stroke="#fff" stroke-width="4" paint-order="stroke" font-family="sans-serif">' +
            (p.short || p.name).replaceAll('&', '&amp;') +
            '</text>',
        )
        .join('')
  return svg(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      (focus ? 880 : 1100) +
      '" height="' +
      (focus ? 495 : 1100) +
      '" viewBox="' +
      frame +
      '"><rect width="100%" height="100%" fill="#e6f0f7"/><g transform="translate(' +
      tx +
      ' ' +
      ty +
      ') scale(' +
      scale +
      ')">' +
      body +
      (focus ? '' : marker) +
      '</g>' +
      (focus ? marker : '') +
      '</svg>',
  )
}

export function prepare(input, photos) {
  const { id, name, summary, accuracy, width, height } = input
  const site = {
    id: identifier(id),
    name: text(name, '校名'),
    summary: text(summary, '简介'),
    accuracy: text(accuracy, '精度说明'),
  }
  site.sources = input.sources.map((s) => ({ label: text(s.label, '资料标题'), url: website(s.url) }))
  number(width, 'width', 1)
  number(height, 'height', 1)
  const k = 1030 / Math.max(width, height)
  const X = (x) => 620 + (number(x, 'x', 0, width) - width / 2) * k
  const Z = (y) => 760 + (number(y, 'y', 0, height) - height / 2) * k
  const path = (pts, n = 2) => {
    assert(Array.isArray(pts) && pts.length >= n, '折线点数不足')
    return pts.map(([x, y], i) => (i ? 'L' : 'M') + X(x) + ' ' + Z(y)).join(' ')
  }
  const boundary = input.boundary || [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ]
  site.outline = path(boundary, 3) + 'Z'
  const area = boundary.reduce((s, [x, y], i) => {
    const b = boundary[(i + 1) % boundary.length]
    return s + x * b[1] - y * b[0]
  }, 0)
  assert(Math.abs(area) > 0, '校园轮廓面积为零')
  site.roads = input.roads.map((pts) => ({ path: path(pts) }))
  assert(input.places.length > 0, '至少需要一处地点')
  const ids = new Set()
  function part(v, building) {
    const b = {
      x: X(v.x),
      z: Z(v.y),
      w: k * number(v.w, 'w', 0.01, width),
      d: k * number(v.d, 'd', 0.01, height),
      a: (number(v.angle ?? 0, 'angle', -360, 360) * Math.PI) / 180,
    }
    if (building) {
      b.floors = number(v.floors, 'floors', 1, 100)
      assert(Number.isInteger(b.floors), '楼层必须为整数')
    }
    return b
  }
  site.places = input.places.map((p) => {
    const id = identifier(p.id),
      type = p.type,
      kind = p.kind ?? 'building'
    assert(!ids.has(id), '重复地点 ' + id)
    ids.add(id)
    assert(types.includes(type) && kinds.includes(kind), '地点类别或形状错误 ' + id)
    const b = part(p, kind === 'building' && !p.parts)
    const parts = kind === 'building' ? (p.parts ? p.parts.map((v) => part(v, true)) : [b]) : undefined
    assert(!parts || parts.length, id + ' 没有建筑体块')
    const y = parts ? Math.max(...parts.map((v) => v.floors * 5.6)) + 6 : kind === 'gate' ? 18 : 4
    const accent = p.accent ?? colors[types.indexOf(type)]
    assert(/^#[0-9a-f]{6}$/i.test(accent), '颜色错误 ' + id)
    assert(!p.icon || icons.includes(p.icon), '图标错误 ' + id)
    return {
      ...b,
      parts,
      id,
      type,
      kind,
      y,
      accent,
      icon: p.icon || undefined,
      name: text(p.name, id),
      zone: text(p.zone, id),
      description: text(p.description, id),
      short: p.short ? text(p.short, id) : undefined,
      keywords: p.keywords ? text(p.keywords, id) : '',
      priority: number(p.priority ?? 70, 'priority', 0, 100),
      capacity: p.capacity == null ? undefined : number(p.capacity, 'capacity', 1),
      yaw: p.yaw == null ? undefined : (number(p.yaw, 'yaw', -360, 360) * Math.PI) / 180,
    }
  })
  const tours = input.tours?.length
    ? input.tours
    : [{ name: '校园导览', desc: '按地点清单依次浏览', ids: [...ids] }]
  site.tours = tours.map((t, i) => {
    assert(
      Array.isArray(t.ids) && t.ids.length && t.ids.every((id) => ids.has(id)),
      '路线含未知地点或为空 ' + t.name,
    )
    return {
      name: text(t.name, '路线'),
      desc: text(t.desc, '站点说明'),
      ids: t.ids,
      icon: ['waves', 'school', 'bike'][i % 3],
      color: colors[i % colors.length],
    }
  })
  const records = {},
    files = new Set(),
    seen = new Map()
  for (const id of Object.keys(photos)) assert(ids.has(id), '照片对应地点不存在 ' + id)
  for (const p of site.places) {
    const a = photos[p.id]
    if (!a) {
      records[p.id] = {
        image: map(site, p),
        scope: '位置示意',
        caption: '蓝点为地点中心，尚未配入可核实的照片。',
        source: '依据模型平面绘制',
      }
      continue
    }
    assert(a.name === p.name, '照片名与地点名不一致 ' + p.id)
    assert(
      ['地点实景', '历史实景', '地点航拍', '片区航拍', '周边实景', '室内实景', '实训场景'].includes(
        a.scope,
      ),
      '照片范围不明 ' + p.id,
    )
    text(a.file, '图片文件 ' + p.id)
    assert(!files.has(a.file.toLowerCase()), '多个地点共用照片文件 ' + a.file)
    files.add(a.file.toLowerCase())
    const image = media(a.file)
    assert(!seen.has(image), '图片内容重复，请复核地点 ' + p.id + ' 与 ' + seen.get(image))
    seen.set(image, p.id)
    const r = { image, scope: a.scope, caption: text(a.caption, p.id), source: text(a.source, p.id) }
    if (a.url) r.url = website(a.url)
    if (a.seconds != null) r.seconds = number(a.seconds, 'seconds', 0)
    records[p.id] = r
  }
  return {
    site,
    records,
    plan: input.plan ? media(input.plan) : map(site),
    logo: input.logo ? media(input.logo) : logo,
  }
}
export function load() {
  const config = json('campus.json'),
    photos = json('photos.json')
  const data = prepare(config, photos)
  const counts = {}
  for (const r of Object.values(data.records)) counts[r.scope] = (counts[r.scope] || 0) + 1
  console.log(config.name, config.places.length, '处地点', counts)
  const missing = config.places.filter((p) => !photos[p.id])
  if (missing.length) console.log('未配实景', missing.map((p) => p.id).join(', '))
  if (process.argv.includes('--require-photos')) assert(!missing.length, '实景照片尚未配齐')
  return data
}
