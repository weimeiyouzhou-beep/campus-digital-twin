import { mkdirSync, cpSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { relative, resolve, sep } from 'node:path'
import assert from 'node:assert/strict'
const template = fileURLToPath(new URL('../assets/template', import.meta.url))
const dest = process.argv[2]
assert(dest && process.argv.length === 3, '用法: node scripts/create.mjs <新项目目录>')
const target = resolve(dest)
assert(!existsSync(target), '目录已存在。请使用新目录，以免覆盖已有文件。')
assert(!target.startsWith(template + sep), '请在模板目录之外创建项目')
mkdirSync(target, { recursive: true })
cpSync(template, target, {
  recursive: true,
  force: false,
  errorOnExist: true,
  filter: (path) => !/(^|[\\/])(node_modules|dist|test-output|\.git|\.openai|\.env.*)($|[\\/])/.test(relative(template,path)),
})
console.log(
  '已创建',
  target,
  '\n进入新目录后执行 npm ci 和 npm test。编辑 campus.json 与 photos.json 适配目标校区。',
)
