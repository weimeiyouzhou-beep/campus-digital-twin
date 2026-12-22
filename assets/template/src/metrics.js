import { places } from './places.js'
// Simulated by default. A JSON endpoint can be supplied in the deployment.
const settings = globalThis.CAMPUS_CONFIG || {}
export const monitored = places.filter((p) => !['park', 'gate'].includes(p.type))
let feed = null,
  failed = false
export function source() {
  if (!settings.endpoint) return '模拟数据'
  if (failed) return '连接失败'
  return feed ? '已接入' : '连接中'
}
export async function connect(notify) {
  if (!settings.endpoint) return
  async function pull() {
    const abort = new AbortController(),
      timer = setTimeout(() => abort.abort(), 9000)
    try {
      const response = await fetch(settings.endpoint, { signal: abort.signal, cache: 'no-store' })
      if (!response.ok) throw Error()
      const json = await response.json(),
        data = {}
      for (const { id } of monitored) {
        const entry = json.places?.[id]
        if (
          entry &&
          Number.isSafeInteger(entry.people) &&
          entry.people >= 0 &&
          Number.isFinite(entry.kw) &&
          entry.kw >= 0
        )
          data[id] = { people: entry.people, kw: entry.kw }
      }
      const time = Date.parse(json.timestamp)
      if (!Object.keys(data).length || !Number.isFinite(time)) throw Error()
      feed = { data, time }
      failed = false
    } catch {
      failed = true
      feed = null
    } finally {
      clearTimeout(timer)
      notify()
      setTimeout(pull, 30000)
    }
  }
  await pull()
}
export const chinaTime = (ms) => new Date(ms + 28800000).toISOString()
export function snapshot(now = Date.now()) {
  if (settings.endpoint) return feed || { time: null, data: {} }
  const data = {},
    date = chinaTime(now),
    hour = +date.slice(11, 13) + date.slice(14, 16) / 60
  const peak = (h, r) => Math.exp(-Math.pow((hour - h) / r, 2))
  const work = peak(10, 2.2) + peak(15, 2.3) + 0.44 * peak(19, 1.75)
  monitored.forEach(({ id, type, group, capacity: customCapacity }, i) => {
    const capacity =
      customCapacity ??
      (group ? 460 : type === 'sport' ? 290 : type === 'life' ? 850 : type === 'office' ? 175 : 400)
    const trend = group
      ? 0.86 - 0.59 * work
      : type === 'sport'
        ? 0.08 + 0.68 * peak(17.5, 1.6) + 0.31 * peak(7, 1.5)
        : type === 'life'
          ? 0.01 + 0.39 * peak(7.5, 1) + 0.9 * peak(12, 1) + 0.75 * peak(18, 1.1)
          : 0.01 + 0.81 * work
    const phase = i * 13.8 + Math.floor(now / 15000) * 0.38
    const people = Math.max(
      0,
      Math.round(trend * capacity * (0.87 + 0.1 * Math.sin(phase) + 0.05 * Math.cos(phase * 0.5))),
    )
    const kw = +(capacity * 0.025 + people * 0.086 + 4 * Math.sin(phase * 0.35) + 6).toFixed(1)
    data[id] = { people, kw }
  })
  return { time: now, data }
}
export function total(values, key) {
  return Object.values(values).reduce((sum, row) => sum + row[key], 0)
}
export function series() {
  if (settings.endpoint) return []
  const now = Date.now()
  return Array.from({ length: 25 }, (_, i) => total(snapshot(now - (24 - i) * 3600000).data, 'kw'))
}
