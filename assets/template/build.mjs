import { load } from './data.mjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
const read = (src) => readFileSync(src, 'utf8').replace(/^\uFEFF/, '')
async function compile() {
  const data = load()
  if (process.argv.includes('--check')) return
  const { build } = await import('esbuild')
  const {
    outputFiles: [bundle],
  } = await build({
    plugins: [
      {
        name: 'data',
        setup(ctx) {
          ctx.onResolve({ filter: /^campus-data$/ }, () => ({ path: 'campus-data', namespace: 'config' }))
          ctx.onLoad({ filter: /.*/, namespace: 'config' }, () => ({
            contents: 'export const {site,logo,plan,records} = ' + JSON.stringify(data),
            loader: 'js',
          }))
        },
      },
    ],
    entryPoints: ['src/app.js'],
    platform: 'browser',
    format: 'iife',
    bundle: true,
    target: 'es2020',
    minify: true,
    legalComments: 'inline',
    write: false,
    loader: { '.jpg': 'dataurl', '.png': 'dataurl' },
  })
  const licenses = ['three', 'lucide']
    .map((pkg) => pkg + '\n' + read('node_modules/' + pkg + '/LICENSE'))
    .join('\n\n')
  const html = read('src/page.html')
    .replaceAll('__TITLE__', () => data.site.name)
    .replace('/*STYLE*/', () => read('src/style.css'))
    .replace('</head>', () => '<!--\n' + licenses + '\n-->\n</head>')
    .replace('/*BUNDLE*/', () => bundle.text.replace(/<\/script/gi, '<\\/script'))
  mkdirSync('dist', { recursive: true })
  writeFileSync('dist/index.html', html)
  return html
}
await compile()
if (process.argv.includes('--serve'))
  createServer(async (req, res) => {
    if (!['/', '/index.html'].includes(req.url.split('?')[0])) {
      res.writeHead(404)
      return res.end()
    }
    try {
      const html = await compile()
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(html)
    } catch (e) {
      res.writeHead(500)
      res.end(e.message)
    }
  }).listen(5173, '127.0.0.1', () => console.log('http://127.0.0.1:5173'))
