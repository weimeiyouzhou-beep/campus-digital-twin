import {
  createElement,
  School,
  Grid2X2,
  Landmark,
  BedDouble,
  Volleyball,
  Trees,
  DoorOpen,
  Building2,
  Route,
  Activity,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  ChevronLeft,
  Focus,
  Plus,
  Minus,
  Box,
  Map,
  Layers,
  Orbit,
  CircleHelp,
  Info,
  Sun,
  Moon,
  Maximize,
  Minimize,
  ArrowUpRight,
  X,
  BookOpen,
  Waves,
  Bike,
  Play,
  Pause,
  MapPin,
  SkipForward,
  SkipBack,
  ArrowLeft,
  Ship,
  Utensils,
  LocateFixed,
  MapPinned,
  ChartNoAxesCombined,
  RotateCcw,
  Camera,
  Images,
  ImagePlus,
} from 'lucide'
import { photoBrowser, thumbnail, placePhoto, photoLabel } from './photos.js'
import { makeView } from './view.js'
import { logo, plan, site } from 'campus-data'
import { categories as cats, places, byId, tours } from './places.js'
import { source, snapshot, chinaTime, connect, series, total } from './metrics.js'

const icons = {
  grid: Grid2X2,
  school: School,
  landmark: Landmark,
  bed: BedDouble,
  ball: Volleyball,
  trees: Trees,
  gate: DoorOpen,
  campus: Building2,
  route: Route,
  activity: Activity,
  search: Search,
  panelClose: PanelLeftClose,
  panelOpen: PanelLeftOpen,
  right: ChevronRight,
  left: ChevronLeft,
  focus: LocateFixed,
  plus: Plus,
  minus: Minus,
  cube: Box,
  map: Map,
  layers: Layers,
  rotate: Orbit,
  help: CircleHelp,
  about: Info,
  sun: Sun,
  moon: Moon,
  expand: Maximize,
  shrink: Minimize,
  external: ArrowUpRight,
  close: X,
  book: BookOpen,
  waves: Waves,
  bike: Bike,
  play: Play,
  pause: Pause,
  point: MapPin,
  next: SkipForward,
  prev: SkipBack,
  back: ArrowLeft,
  ship: Ship,
  food: Utensils,
  marker: MapPinned,
  chart: ChartNoAxesCombined,
  reset: RotateCcw,
  camera: Camera,
  photos: Images,
  replace: ImagePlus,
}
const $ = (key) => document.querySelector(key),
  $$ = (key) => [...document.querySelectorAll(key)]
const panel = $('#panel'),
  modal = $('#modal'),
  labels = $('#labels'),
  mobile = matchMedia('(max-width:900px), (max-height:540px)')
const small = () => matchMedia('(max-width:720px) and (min-height:541px)').matches
const svg = (name, size = 18) =>
  createElement(icons[name], { width: size, height: size, 'stroke-width': 1.9, 'aria-hidden': 'true' })
    .outerHTML
for (const el of $$('[data-icon]')) {
  const k = el.dataset.icon
  el.outerHTML = svg(
    k,
    { about: 15, help: 15, external: 16, focus: 21, plus: 21, minus: 21, expand: 20 }[k] || 19,
  )
}
$('#logo').src = logo
$('#preview').src = plan
const badge = (k, color, size = 18) =>
  '<span class="badge" style="--badge:' + color + '">' + svg(k, size) + '</span>'
const markerIcon = (p) => p.icon || cats[p.type][1]
const markerColor = (p) => (p.kind === 'lake' ? '#0a9dc7' : cats[p.type][2])
const symbol = (p) => badge(markerIcon(p), markerColor(p))
const byRank = [...places].sort((a, b) => b.priority - a.priority)
let tab = 'overview',
  cat = '',
  query = '',
  selected = null,
  route = null,
  stop = 0,
  autoplay = false,
  playTimer,
  turning = false,
  view,
  stats = snapshot(),
  showLabels = true,
  showMetrics = true
const compact = (flag) => {
  document.body.classList.toggle('compact', flag)
  view?.resize()
}
function notify(message) {
  const t = $('#toast')
  t.textContent = message
  t.hidden = false
  clearTimeout(notify.timer)
  notify.timer = setTimeout(() => (t.hidden = true), 2400)
}
function clock() {
  const now = Date.now(),
    s = chinaTime(now)
  $('#clock time').textContent = s.slice(11, 19)
  $('#clock small').textContent =
    s.slice(0, 10).replaceAll('-', '.') + '  周' + '日一二三四五六'[new Date(now + 28800000).getUTCDay()]
}
clock()
setInterval(clock, 1000)
function format(n, d = 0) {
  return n.toLocaleString('zh-CN', { maximumFractionDigits: d })
}
function feedMark() {
  return '<span class="pill ' + (source() === '已接入' ? 'connected' : '') + '">' + source() + '</span>'
}
function metrics(p) {
  const row = stats.data[p.id]
  if (!row) return tab === 'monitor' ? '<div class="stats small">此处暂无监测数据</div>' : ''
  return (
    '<section class="stats"><div class="line">运行监测' +
    feedMark() +
    '</div><div class="line">在场人数<strong>' +
    format(row.people) +
    ' 人</strong></div><div class="line">用电功率<strong>' +
    format(row.kw, 1) +
    ' kW</strong></div></section>'
  )
}
function monitor() {
  const data = stats.data,
    values = series(),
    max = Math.max(...values)
  const points = values.map((v, i) => i * 10 + ',' + (70 - (62 * v) / max)).join(' ')
  const chart = values.length
    ? '<h3>近 24 小时用电功率</h3><svg class="chart" role="img" aria-label="模拟功率曲线，最高约 ' +
      Math.round(max) +
      ' 千瓦" viewBox="0 0 240 78" preserveAspectRatio="none"><defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#327dfc" stop-opacity=".34"/><stop offset="1" stop-color="#327dfc" stop-opacity=".01"/></linearGradient></defs><path d="M0 10 H240 M0 40 H240 M0 70 H240" stroke="currentColor" opacity=".12" stroke-dasharray="4 4"/><polygon points="0,74 ' +
      points +
      ' 240,74" fill="url(#wash)"/><polyline points="' +
      points +
      '" stroke="#327dfc" stroke-width="2.6" fill="none" stroke-linejoin="round"/></svg><div class="line"><small>24 小时前</small><small>峰值 ' +
      format(max) +
      ' kW</small><small>现在</small></div>'
    : ''
  const rows = Object.keys(data)
    .sort((a, b) => data[b].people - data[a].people)
    .map(
      (id) =>
        '<button class="row" data-id="' +
        id +
        '">' +
        symbol(byId[id]) +
        '<span>' +
        byId[id].name +
        '</span><em>' +
        data[id].people +
        ' 人</em></button>',
    )
    .join('')
  return (
    '<div class="detail"><div class="line">' +
    feedMark() +
    (stats.time
      ? '<small>' + chinaTime(stats.time).slice(5, 19).replace('T', ' ') + ' 更新</small>'
      : '暂无数据') +
    '</div>' +
    (rows
      ? '<div class="stats"><div class="line">监测地点<strong>' +
        Object.keys(data).length +
        ' 处</strong></div><div class="line">在场人数<strong>' +
        format(total(data, 'people')) +
        ' 人</strong></div><div class="line">用电功率<strong>' +
        format(total(data, 'kw'), 1) +
        ' kW</strong></div></div>' +
        chart +
        '<div class="divider"></div><h3>各地点在场人数</h3>'
      : '') +
    '</div>' +
    rows
  )
}
function refresh() {
  stats = snapshot()
  if (tab === 'monitor' && !selected) {
    const list = $('.scroll')
    if (list) {
      const y = list.scrollTop
      list.innerHTML = monitor()
      list.scrollTop = y
    }
  }
  if (selected && $('#readings')) $('#readings').innerHTML = metrics(selected)
  view?.invalidate()
}
const covers = Object.fromEntries(Object.keys(cats).map((k) => [k, places.find((p) => p.type === k)?.id]))
const photos = photoBrowser({ panel, modal, svg, notify, locate: go })
let scrollBeforeDetail = 0
function listing() {
  const term = query.trim().replace(/\s/g, '')
  const found = places.filter(
    (p) =>
      (!cat || cat === 'all' || p.type === cat) &&
      [p.name, p.zone, p.group || '', p.keywords].some((k) => k.includes(term)),
  )
  if (!term && !cat)
    return Object.entries(cats)
      .map(([key, [name, ic, color]], i) => {
        const n = key === 'all' ? places.length : places.filter((p) => p.type === key).length
        return (
          (i === 1 ? '<div class="divider"></div>' : '') +
          '<button class="row ' +
          key +
          '" data-cat="' +
          key +
          '">' +
          (covers[key] ? thumbnail(covers[key]) : badge(ic, color)) +
          '<span>' +
          name +
          '</span><em>' +
          n +
          '</em>' +
          svg('right', 15) +
          '</button>'
        )
      })
      .join('')
  return (
    '<div class="subtitle"><span>' +
    (term ? '搜索结果' : '地点列表') +
    '</span><span>' +
    found.length +
    ' 处</span></div>' +
    (found.length
      ? found
          .map(
            (p) =>
              '<button class="row" data-id="' +
              p.id +
              '">' +
              thumbnail(p.id) +
              '<span class="row-name">' +
              p.name +
              '<small>' +
              photoLabel(p.id) +
              '</small></span><em></em>' +
              svg('right', 15) +
              '</button>',
          )
          .join('')
      : '<p class="empty">未找到地点，试试其他关键词</p>')
  )
}
function routeList() {
  return (
    tours
      .map(
        ({ name, desc, ids, icon, color }, i) =>
          '<button class="tour-card" data-tour="' +
          i +
          '">' +
          badge(icon, color, 20) +
          '<span><b>' +
          name +
          ' · ' +
          ids.length +
          ' 站</b><small>' +
          desc +
          '</small></span>' +
          svg('right', 16) +
          '</button>',
      )
      .join('') + '<p class="desc small" style="padding:10px 7px">选择路线逐站查看，或播放自动漫游。</p>'
  )
}
function details(p) {
  const action = route
    ? '<div class="track">' +
      route.ids
        .map(
          (id, i) =>
            '<button data-step="' +
            i +
            '" title="' +
            byId[id].name +
            '" aria-label="' +
            byId[id].name +
            '" class="' +
            (i <= stop ? 'past' : '') +
            '"></button>',
        )
        .join('') +
      '</div>'
    : ''
  const buttons = route
    ? '<button id="previous" aria-label="上一站" ' +
      (!stop ? 'disabled' : '') +
      '>' +
      svg('prev', 16) +
      '</button><button id="play" class="primary">' +
      svg(autoplay ? 'pause' : 'play', 15) +
      (autoplay ? '暂停' : '播放') +
      '</button><button id="next" aria-label="下一站">' +
      svg(stop === route.ids.length - 1 ? 'reset' : 'next', 16) +
      '</button>'
    : '<button id="backHome">' +
      svg('focus', 16) +
      '全景</button><button id="locate" class="primary">' +
      svg('point', 16) +
      '定位</button>'
  return (
    '<div class="detail"><div class="lead">' +
    symbol(p) +
    '<div><h2>' +
    p.name +
    '</h2><p>' +
    cats[p.type][0] +
    ' · ' +
    p.zone +
    '</p></div></div>' +
    action +
    '<div class="place-intro">' +
    placePhoto(p, svg) +
    '<p class="desc">' +
    p.description +
    '</p></div>' +
    (route ? '' : '<div id="readings">' + metrics(p) + '</div>') +
    '<div class="actions">' +
    buttons +
    '</div></div>'
  )
}
function renderPanel() {
  const back = selected || cat
  const title = route
    ? route.name + ' · ' + (stop + 1) + '/' + route.ids.length
    : selected
      ? '返回' + (tab === 'monitor' ? '监测' : cat ? cats[cat][0] : '索引')
      : cat
        ? cats[cat][0]
        : { overview: '校园探索', monitor: '运行监测', tours: '路线漫游' }[tab]
  panel.classList.toggle('details', !!selected)
  panel.innerHTML =
    '<div class="head">' +
    (back
      ? '<button class="back" id="back">' + svg('back', 17) + title + '</button>'
      : '<h2>' + title + '</h2>') +
    (!selected && tab === 'overview'
      ? '<button id="openAlbum" title="浏览地点相册">' + svg('photos', 15) + '地点相册</button>'
      : '') +
    '<button id="collapse" class="icon" title="' +
    (selected ? '关闭详情' : '收起面板') +
    '" aria-label="' +
    (selected ? '关闭详情' : '收起面板') +
    '">' +
    svg(selected ? 'close' : 'panelClose') +
    '</button></div>' +
    (!selected && tab === 'overview'
      ? '<label class="find">' +
        svg('search', 17) +
        '<input type="search" id="search" autocomplete="off" placeholder="搜索建筑、景点或设施" aria-label="搜索校园地点"><kbd>/</kbd></label>'
      : '') +
    '<div class="scroll">' +
    (selected
      ? details(selected)
      : tab === 'tours'
        ? routeList()
        : tab === 'monitor'
          ? monitor()
          : listing()) +
    '</div>'
  $('#reopen span').textContent =
    tab === 'overview' ? '校园探索' : tab === 'tours' ? '路线漫游' : '运行监测'
  if (selected) panel.appendChild(panel.querySelector('.actions'))
  if ($('#search')) {
    const input = $('#search')
    input.value = query
    input.oninput = () => {
      query = input.value
      $('.scroll').innerHTML = listing()
      $('.scroll').scrollTop = 0
      view?.invalidate()
    }
    input.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) $('.scroll [data-id]')?.click()
    }
  }
  view?.invalidate()
}
function resetPanel() {
  clearTimeout(playTimer)
  autoplay = false
  route = null
  selected = null
  view?.select(null)
}
function tabTo(next, open = true) {
  resetPanel()
  tab = next
  cat = query = ''
  for (const b of $$('[data-tab]')) {
    b.classList.toggle('current', b.dataset.tab === tab)
    b.setAttribute('aria-pressed', b.dataset.tab === tab)
  }
  renderPanel()
  compact(!open)
  view?.spin(false)
  view?.overview()
}
function go(p) {
  if (!p) return
  if (!route && tab === 'tours') tabTo('overview')
  if (!selected) scrollBeforeDetail = $('.scroll')?.scrollTop || 0
  selected = p
  renderPanel()
  compact(false)
  view?.spin(false)
  view?.select(p.id)
  view?.focus(p, route ? 1250 : 810)
}
function closeDetail(collapse = false) {
  resetPanel()
  renderPanel()
  $('.scroll').scrollTop = scrollBeforeDetail
  compact(collapse)
  view?.overview()
}
function play(on) {
  autoplay = on
  clearTimeout(playTimer)
  if (on)
    playTimer = setTimeout(() => {
      if (!route) return
      if (stop === route.ids.length - 1) play(false)
      else stepTo(stop + 1, true)
    }, 6300)
  if (route) renderPanel()
}
function stepTo(index, auto = false) {
  stop = index
  go(byId[route.ids[stop]])
  play(auto)
}
panel.onclick = (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const { id, cat: key, tour, step } = b.dataset
  if (id) go(byId[id])
  else if (key) {
    cat = key
    query = ''
    renderPanel()
    view?.overview()
  } else if (tour) {
    route = tours[+tour]
    stepTo(0)
  } else if (step) stepTo(+step)
  else
    switch (b.id) {
      case 'openAlbum':
        photos.open(cat)
        break
      case 'placePhoto':
        if (autoplay) play(false)
        photos.view(selected)
        break
      case 'previous':
        stepTo(stop - 1)
        break
      case 'next':
        stepTo((stop + 1) % route.ids.length)
        break
      case 'play':
        if (!autoplay && stop === route.ids.length - 1) stepTo(0, true)
        else play(!autoplay)
        break
      case 'back':
        if (selected) closeDetail()
        else {
          cat = query = ''
          renderPanel()
        }
        break
      case 'collapse':
        if (selected) closeDetail(mobile.matches)
        else compact(true)
        break
      case 'backHome':
        closeDetail(mobile.matches)
        break
      case 'locate':
        view?.spin(false)
        view?.focus(selected)
        break
    }
}
for (const b of $$('[data-tab]')) b.onclick = () => tabTo(b.dataset.tab)
$('#reopen').onclick = () => compact(false)
// Screen-space pins in world coordinates. Cull neighbours after every camera move.
for (const p of byRank) {
  const b = document.createElement('button')
  p.pin = b
  b.className = 'pin'
  b.hidden = true
  b.style.setProperty('--pin', markerColor(p))
  b.dataset.for = p.id
  b.innerHTML = svg(markerIcon(p), 15) + '<span></span><strong hidden></strong>'
  b.onclick = () => {
    if (route) {
      resetPanel()
    }
    go(p)
  }
  labels.append(b)
}
function projectLabels(pose, project, scale, w, h) {
  const flat = view.flat(),
    narrow = small()
  $('#dial').style.transform = 'rotate(' + pose.yaw + 'rad)'
  for (const id of ['top', 'three']) {
    const on = (id === 'top') === flat
    $('#' + id).classList.toggle('active', on)
    $('#' + id).setAttribute('aria-pressed', on)
  }
  const occupied = []
  const density = pose.zoom > 1.63 || cat || query || tab === 'monitor',
    term = query.trim().replace(/\s/g, '')
  const cap = narrow ? (density ? 7 : 5) : density ? 22 : w < 1150 ? 9 : 11
  const r = panel.getBoundingClientRect(),
    bar = $('header').offsetHeight
  const ordered = selected ? [selected, ...byRank.filter((p) => p !== selected)] : byRank
  for (const p of ordered) {
    const b = p.pin,
      on = p === selected,
      metric = tab === 'monitor' && showMetrics && stats.data[p.id]
    const [x, y] = project(p)
    const show =
      showLabels &&
      (!route || on) &&
      (on ||
        (occupied.length < cap &&
          (density || p.priority >= 65) &&
          (!selected || pose.zoom > 1.5) &&
          (!cat || cat === 'all' || p.type === cat) &&
          (!term || [p.name, p.zone, p.group || '', p.keywords].some((k) => k.includes(term))) &&
          (tab !== 'monitor' || !!stats.data[p.id])))
    if (!show || x < 0 || x > w || y < 0 || y > h) {
      b.hidden = true
      continue
    }
    let name = density || on ? p.name : p.short || p.name
    if (name.length > 9) name = p.short || name.slice(0, 8) + '…'
    const stick = flat ? 10 : narrow ? 14 : on ? 28 : 20
    const width = (narrow ? 34 : 44) + (narrow ? 11 : 13.4) * name.length + (metric ? 54 : 0)
    const top = y - stick - (narrow ? 25 : 29),
      left = x - width / 2,
      right = x + width / 2
    if (
      !on &&
      (right > w - 6 ||
        left < 5 ||
        top < 5 ||
        y > h - 18 ||
        (right > w - 101 && (top < 105 || Math.abs(y - h * 0.5) < 110)) ||
        (left < r.right + 4 && top < r.bottom - bar + 5 && y > r.top - bar) ||
        (y > h - 79 && right > w / 2 - 227 && left < w / 2 + 227) ||
        (w > 900 && h > 636 && left < 188 && y > h - (h > 750 ? 170 : 90)) ||
        occupied.some((a) => a.left < right + 11 && a.right > left - 11 && a.y > top - 6 && a.top < y + 6))
    ) {
      b.hidden = true
      continue
    }
    occupied.push({ left, right, top, y })
    if (b.children[1].textContent !== name) b.children[1].textContent = name
    const num = b.children[2]
    num.hidden = !metric
    if (metric) num.textContent = metric.people + ' 人'
    b.hidden = false
    b.classList.toggle('on', on)
    b.style.setProperty('--stick', stick + 'px')
    b.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(top) + 'px) translateX(-50%)'
  }
}
const layers = $('#layers-box')
function renderLayers() {
  const list = [
    ['pins', '地点标注', showLabels],
    ['nature', '树木植被', true],
    ['lights', '路灯', true],
    ['values', '监测数值', showMetrics],
  ]
  layers.innerHTML =
    '<h3>图层显示</h3>' +
    list
      .map(
        ([key, title, on]) =>
          '<label>' +
          title +
          '<input role="switch" type="checkbox" data-layer="' +
          key +
          '" ' +
          (on ? 'checked' : '') +
          '></label>',
      )
      .join('') +
    '<button class="row" id="viewPlan">' +
    svg('map', 16) +
    '校园平面图</button>'
  $('#viewPlan').onclick = () => dialog('plan')
  layers.onchange = (e) => {
    const k = e.target.dataset.layer,
      v = e.target.checked
    if (k === 'pins') showLabels = v
    else if (k === 'values') {
      showMetrics = v
      if (v && tab !== 'monitor') tabTo('monitor', !mobile.matches)
    } else view?.layer(k, v)
    view?.invalidate()
  }
}
renderLayers()
$('#layers').onclick = () => {
  layers.hidden = !layers.hidden
  $('#layers').classList.toggle('active', !layers.hidden)
  $('[data-layer=values]').parentElement.hidden = tab !== 'monitor'
  if (!layers.hidden && small() && !document.body.classList.contains('compact')) compact(true)
}
document.addEventListener('pointerdown', (e) => {
  if (!layers.hidden && !e.target.closest('#layers,#layers-box')) $('#layers').click()
})
$('#plus').onclick = () => view?.zoomBy(1.28)
$('#minus').onclick = () => view?.zoomBy(1 / 1.28)
$('#compass').onclick = () => {
  view?.spin(false)
  view?.north()
}
function setCamera(flat) {
  if (selected) closeDetail(mobile.matches)
  view?.spin(false)
  view?.overview(flat)
}
$('#three').onclick = () => setCamera(false)
$('#top').onclick = () => setCamera(true)
$('#home').onclick = () => {
  tabTo('overview', !mobile.matches)
  showLabels = true
  $('[data-layer=pins]').checked = true
}
$('#rotate').onclick = () => {
  if (autoplay) play(false)
  view?.spin(!turning)
}
for (const id of ['day', 'night'])
  $('#' + id).onclick = () => {
    document.body.classList.toggle('night', id === 'night')
    for (const k of ['day', 'night']) {
      $('#' + k).classList.toggle('active', id === k)
      $('#' + k).setAttribute('aria-pressed', id === k)
    }
    view?.night(id === 'night')
  }
$('#fullscreen').onclick = async () => {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen()
    else await document.exitFullscreen()
  } catch {
    notify('请使用浏览器的全屏功能')
  }
}
document.onfullscreenchange = () =>
  ($('#fullscreen').innerHTML = svg(document.fullscreenElement ? 'shrink' : 'expand', 20))
const about =
  '<p>' +
  site.summary +
  '</p><h3>建模说明</h3><p>共 ' +
  places.length +
  ' 处地点。' +
  site.accuracy +
  ' 数据来源见运行监测标记。模型仅供浏览，不用于测量或导航。</p><div class="links">' +
  site.sources
    .map((s) => '<a target="_blank" rel="noopener noreferrer" href="' + s.url + '">' + s.label + '</a>')
    .join('') +
  '</div>'
function dialog(kind) {
  if (autoplay) play(false)
  if (!layers.hidden) $('#layers').click()
  const titles = { about: site.name, help: '操作帮助', plan: '校园平面图' }
  const help =
    '<h3>探索校园</h3><p>点选楼体或标注可查看详情。点击左侧地点分类，或按 / 搜索。点击右侧准星可恢复总览，点击指南针可回到正北。</p><h3>调整视角</h3><p>拖动旋转，滚轮缩放。右键拖动或按住 Shift 拖动平移。俯视图中可直接拖动平移。触屏可用双指缩放和平移。</p><h3>键盘操作</h3><p>方向键旋转视角，+ 和 − 缩放，Home 复位，Esc 返回。漫游可暂停，也可点选进度条切换站点。</p><div class="actions"><button id="alsoPlan" class="primary">查看校园平面图</button></div>'
  modal.className = kind
  modal.setAttribute('aria-label', titles[kind])
  modal.innerHTML =
    '<div class="head"><h2>' +
    titles[kind] +
    '</h2><button class="icon" aria-label="关闭">' +
    svg('close') +
    '</button></div>' +
    (kind === 'about'
      ? about
      : kind === 'help'
        ? help
        : '<img alt="校园平面图，北向上" src="' + plan + '">')
  modal.querySelector('button').onclick = () => modal.close()
  if (kind === 'help')
    modal
      .querySelector('p')
      .insertAdjacentHTML(
        'afterend',
        '<h3>地点相册</h3><p>从校园探索打开相册，按分类浏览并定位。点击地点详情的照片可看大图和出处。片区航拍展示周边环境，部分楼号或入口无法确认。更换照片仅保存在当前浏览器。</p>',
      )
  if ($('#alsoPlan')) $('#alsoPlan').onclick = () => dialog('plan')
  if (!modal.open) modal.showModal()
}
modal.onclick = (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      modal.close()
  }
}
$('#brand').onclick = $('#sources').onclick = () => dialog('about')
$('#mini').onclick = () => dialog('plan')
$('#help').onclick = () => dialog('help')
window.onkeydown = (e) => {
  if (modal.open || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape') {
    if (!layers.hidden) $('#layers').click()
    else if (selected) closeDetail(mobile.matches)
    else if (cat || query) {
      cat = query = ''
      renderPanel()
    } else compact(true)
    return
  }
  if (e.target.tagName === 'INPUT') return
  const fn = {
    '/': () => {
      tabTo('overview')
      $('#search').focus()
    },
    Home: () => $('#home').click(),
    '+': () => view?.zoomBy(1.25),
    '=': () => view?.zoomBy(1.25),
    '-': () => view?.zoomBy(0.8),
    ArrowLeft: () => view?.tilt(26, 0),
    ArrowRight: () => view?.tilt(-26, 0),
    ArrowUp: () => view?.tilt(0, 20),
    ArrowDown: () => view?.tilt(0, -20),
  }[e.key]
  if (fn) {
    e.preventDefault()
    fn()
  }
}
compact(mobile.matches)
renderPanel()
mobile.addEventListener('change', () => compact(mobile.matches && !selected))
connect(refresh)
setInterval(refresh, 15000)
requestAnimationFrame(() =>
  requestAnimationFrame(() => {
    try {
      view = makeView($('#scene'), {
        render(...args) {
          projectLabels(...args)
          $('#loader').hidden = true
        },
        spin(on) {
          turning = on
          $('#rotate').classList.toggle('active', on)
          $('#rotate').setAttribute('aria-pressed', on)
        },
        interact() {
          if (autoplay) play(false)
        },
        pick(p) {
          if (p) {
            if (route) resetPanel()
            go(p)
          } else if (selected) closeDetail(mobile.matches)
        },
      })
    } catch (error) {
      console.error(error)
      $('#loader').innerHTML =
        '<div style="text-align:center"><img alt="校园平面图" style="max-height:63vh;max-width:90%" src="' +
        plan +
        '"><p>三维模型加载失败，请使用支持 WebGL 2 的浏览器并开启硬件加速。</p><button class="primary" id="fallback">查看平面图</button></div>'
      $('#fallback').onclick = () => dialog('plan')
    }
  }),
)
