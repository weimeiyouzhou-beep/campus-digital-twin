import { site, records } from 'campus-data'
import { places, categories, byId } from './places.js'
const custom = new Map()
const original = (id) => records[id].image
const scope = (id) => (custom.has(id) ? '我的照片' : records[id].scope)
const src = (id) => custom.get(id) || original(id)
const frame = (id, alt = '', large = false) => {
  return (
    '<span class="picture' +
    (large ? ' large' : '') +
    '"><img data-place-photo="' +
    id +
    '" alt="' +
    alt +
    '" src="' +
    src(id) +
    '" decoding="async"></span>'
  )
}
export const thumbnail = (id) => frame(id)
export const photoLabel = (id) => scope(id)
export const placePhoto = (p, svg) =>
  '<button id="placePhoto" aria-label="放大查看' +
  p.name +
  '的' +
  scope(p.id) +
  '">' +
  frame(p.id, p.name + ' · ' + scope(p.id)) +
  '<span class="photo-tag">' +
  svg('camera', 13) +
  scope(p.id) +
  '</span><span class="photo-expand">' +
  svg('expand', 14) +
  '</span></button>'

// Overrides are local to the current browser. No image is sent to a server.
let database
function connectPhotos() {
  return (database ||= new Promise((resolve, reject) => {
    const request = indexedDB.open('campus-photos-' + site.id, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('photos')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  }))
}
async function save(id, file) {
  const db = await connectPhotos()
  await new Promise((resolve, reject) => {
    const tx = db.transaction('photos', 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
    if (file) tx.objectStore('photos').put(file, id)
    else tx.objectStore('photos').delete(id)
  })
}
export function photoBrowser({ panel, modal, svg, locate, notify }) {
  let group = 'all',
    current,
    offset = 0,
    fromAlbum = false
  const find = (selector) => modal.querySelector(selector)
  const matching = () => places.filter((p) => group === 'all' || p.type === group)
  function refresh() {
    for (const img of panel.querySelectorAll('[data-place-photo]')) {
      const id = img.dataset.placePhoto
      if (img.closest('#placePhoto')) {
        img.closest('#placePhoto').outerHTML = placePhoto(byId[id], svg)
      } else {
        const sub = img.closest('.row')?.querySelector('.row-name small')
        if (sub) sub.textContent = scope(id)
        img.parentElement.outerHTML = thumbnail(id)
      }
    }
  }
  connectPhotos()
    .then((db) => {
      const tx = db.transaction('photos', 'readonly')
      const req = tx.objectStore('photos').openCursor()
      let changed = false
      req.onsuccess = () => {
        const cursor = req.result
        if (!cursor) return
        if (records[cursor.key] && !custom.has(cursor.key)) {
          custom.set(cursor.key, URL.createObjectURL(cursor.value))
          changed = true
        }
        cursor.continue()
      }
      tx.oncomplete = () => {
        if (!changed) return
        refresh()
        if (modal.open && modal.className === 'album') album()
        if (modal.open && modal.className === 'photo-view') view(current, fromAlbum)
      }
    })
    .catch(() => {})
  const close = '<button class="icon photo-close" aria-label="关闭">' + svg('close') + '</button>'
  function show(kind, title, content) {
    modal.className = kind
    modal.setAttribute('aria-label', title)
    modal.innerHTML = content
    find('.photo-close').onclick = () => modal.close()
    if (!modal.open) modal.showModal()
    else find('.photo-close').focus({ preventScroll: true })
    modal.scrollTop = 0
  }
  function album() {
    const list = matching()
    show(
      'album',
      '校园地点相册',
      '<div class="head"><h2>校园地点相册 <small>' +
        list.length +
        ' 处</small></h2>' +
        close +
        '</div>' +
        '<div class="photo-filters">' +
        Object.entries(categories)
          .map(
            ([key, [name]]) =>
              '<button data-filter="' +
              key +
              '" aria-pressed="' +
              (group === key) +
              '">' +
              name +
              '</button>',
          )
          .join('') +
        '</div><div class="photo-grid">' +
        list
          .map(
            (p) =>
              '<button class="photo-tile" data-photo="' +
              p.id +
              '">' +
              frame(p.id) +
              '<span class="tile-name">' +
              p.name +
              '</span><small>' +
              scope(p.id) +
              '</small></button>',
          )
          .join('') +
        '</div>',
    )
    const grid = find('.photo-grid')
    grid.scrollTop = offset
    grid.onclick = (e) => {
      const tile = e.target.closest('[data-photo]')
      if (!tile) return
      offset = grid.scrollTop
      view(
        list.find((p) => p.id === tile.dataset.photo),
        true,
      )
    }
    find('.photo-filters').onclick = (e) => {
      const key = e.target.dataset.filter
      if (!key) return
      group = key
      offset = 0
      album()
      find('[aria-pressed=true]').focus({ preventScroll: true })
    }
  }
  async function replace(p, file, button) {
    const id = p.id
    const error = (message) => {
      if (button.isConnected) find('.photo-status').textContent = message
    }
    if (
      file &&
      (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024)
    ) {
      error('请选择不超过 12 MB 的 JPG、PNG 或 WebP 图片。')
      return
    }
    button.disabled = true
    let url
    if (file) {
      url = URL.createObjectURL(file)
      const image = new Image()
      image.src = url
      try {
        await image.decode()
      } catch {
        URL.revokeObjectURL(url)
        error('无法读取这张图片，请选择其他文件。')
        button.disabled = false
        return
      }
    }
    let saved = true
    try {
      await save(id, file)
    } catch {
      saved = false
    }
    if (custom.has(id)) URL.revokeObjectURL(custom.get(id))
    if (file) custom.set(id, url)
    else custom.delete(id)
    refresh()
    const msg = saved
      ? file
        ? '已保存到当前浏览器，仅用于' + p.name + '。'
        : '已恢复默认照片。'
      : '浏览器存储不可用，本次修改仅在当前页面有效。'
    if (button.isConnected) {
      view(p, fromAlbum)
      find('.photo-status').textContent = msg
    } else notify(p.name + ' · ' + msg)
  }
  function turn(direction) {
    const list = matching()
    const index = list.indexOf(current)
    view(list[(index + direction + list.length) % list.length], true)
  }
  function view(p, browse = false) {
    current = p
    fromAlbum = browse
    const id = p.id,
      info = records[id],
      own = custom.has(id)
    const timestamp =
      info.seconds != null
        ? ' · ' +
          Math.floor(info.seconds / 60) +
          ':' +
          String(Math.floor(info.seconds % 60)).padStart(2, '0') +
          ' 视频画面'
        : ''
    const caption = own
      ? '本机选择的照片，仅用于该地点。'
      : info.caption + (info.scope === '片区航拍' ? ' 画面仅供了解周边环境。' : '')
    const credit =
      own || !info.url
        ? own
          ? ''
          : '<small class="photo-status">' + info.source + timestamp + '</small>'
        : '<a class="credit" target="_blank" rel="noopener noreferrer" href="' +
          info.url +
          '">' +
          info.source +
          timestamp +
          svg('external', 14) +
          '</a>'
    const list = matching()
    const nav = browse
      ? '<button class="photo-return" id="toAlbum">' +
        svg('left', 16) +
        '相册</button><span class="photo-count">' +
        (list.indexOf(p) + 1) +
        ' / ' +
        list.length +
        '</span>'
      : ''
    const arrows =
      browse && list.length > 1
        ? '<button class="photo-prev" aria-label="上一张">' +
          svg('left', 20) +
          '</button><button class="photo-next" aria-label="下一张">' +
          svg('right', 20) +
          '</button>'
        : ''
    show(
      'photo-view',
      p.name + ' · ' + scope(id),
      '<div class="head">' +
        nav +
        '<h2>' +
        p.name +
        '</h2>' +
        close +
        '</div><div class="photo-stage">' +
        frame(id, p.name + ' · ' + scope(id), true) +
        arrows +
        '</div>' +
        '<p class="photo-caption"><strong>' +
        scope(id) +
        '</strong>' +
        caption +
        '</p>' +
        credit +
        '<div class="photo-tools"><button id="replacePhoto">' +
        svg('replace', 16) +
        '更换照片</button>' +
        (own ? '<button id="resetPhoto">' + svg('reset', 15) + '恢复默认</button>' : '') +
        (browse ? '<button id="showPlace" class="primary">' + svg('point', 15) + '地图定位</button>' : '') +
        '<input type="file" id="photoFile" hidden accept="image/jpeg,image/png,image/webp"></div>' +
        '<small role="status" class="photo-status">换图仅保存在当前浏览器，可随时恢复。</small>',
    )
    const input = find('#photoFile'),
      button = find('#replacePhoto')
    button.onclick = () => input.click()
    input.onchange = () => {
      const file = input.files[0]
      input.value = ''
      if (file) replace(p, file, button)
    }
    if (own) find('#resetPhoto').onclick = (e) => replace(p, null, e.currentTarget)
    if (browse) {
      find('#toAlbum').onclick = album
      find('#showPlace').onclick = () => {
        modal.close()
        locate(p)
      }
      if (arrows) {
        find('.photo-prev').onclick = () => turn(-1)
        find('.photo-next').onclick = () => turn(1)
      }
    }
  }
  modal.addEventListener('keydown', (e) => {
    if (modal.className === 'photo-view' && fromAlbum && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      turn(e.key === 'ArrowRight' ? 1 : -1)
    }
  })
  return {
    view,
    open(key) {
      group = key || 'all'
      offset = 0
      album()
    },
  }
}
