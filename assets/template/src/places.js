import { site } from 'campus-data'
const keys = {
  all: ['全部地点', 'grid', '#2266e8'],
  study: ['教学科研', 'school', '#2769ed'],
  office: ['行政服务', 'landmark', '#7957d5'],
  life: ['生活住宿', 'bed', '#ef8930'],
  sport: ['体育运动', 'ball', '#089e82'],
  park: ['景观广场', 'trees', '#54a339'],
  gate: ['校园出入口', 'gate', '#51839e'],
}
export const { places, outline, roads, tours } = site
// Keep at least one overview label when all configured priorities are low.
if (!places.some((p) => p.priority >= 65))
  places.reduce((a, b) => (a.priority >= b.priority ? a : b)).priority = 65
export const categories = Object.fromEntries(
  Object.entries(keys).filter(([type]) => type === 'all' || places.some((p) => p.type === type)),
)
export const byId = Object.fromEntries(places.map((p) => [p.id, p]))
