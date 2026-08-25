import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const sourceDir = join(projectRoot, '..', 'JPG格式')
const outputDir = join(projectRoot, 'public', 'pages')
const supported = new Set(['.jpg', '.jpeg', '.png', '.webp'])

let sourceEntries
try {
  sourceEntries = await readdir(sourceDir, { withFileTypes: true })
} catch (error) {
  if (error.code !== 'ENOENT') throw error

  const manifest = JSON.parse(await readFile(join(outputDir, 'pages.json'), 'utf8'))
  if (!manifest.pages?.length) throw new Error('项目中没有可复用的作品集页面。')
  console.log(`未找到源图片目录，沿用 public/pages 中的 ${manifest.pages.length} 张页面。`)
  process.exit(0)
}

const orderedEntries = sourceEntries
  .filter((entry) => entry.isFile() && supported.has(extname(entry.name).toLowerCase()))
  .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }))

// 原始导出中的“副本4”是空白印刷扉页；若它仍存在则明确排除，
// 避免源文件夹已删除该图时误跳过真正的正式封面。
const entries = orderedEntries.filter((entry) => entry.name !== '2026作品集副本4.jpg')

if (!entries.length) {
  throw new Error(`未在 ${sourceDir} 中找到页面图片。`)
}

await rm(outputDir, { recursive: true, force: true })
await mkdir(outputDir, { recursive: true })

const pages = []
for (const [index, entry] of entries.entries()) {
  const extension = extname(entry.name).toLowerCase().replace('.jpeg', '.jpg')
  const filename = `page-${String(index + 1).padStart(3, '0')}${extension}`
  await copyFile(join(sourceDir, entry.name), join(outputDir, filename))
  pages.push({
    index: index + 1,
    src: `/pages/${filename}`,
    sourceName: entry.name,
  })
}

await writeFile(
  join(outputDir, 'pages.json'),
  `${JSON.stringify({ generatedAt: new Date().toISOString(), pages }, null, 2)}\n`,
  'utf8',
)

console.log(`已同步 ${pages.length} 张作品集页面到 public/pages（从正式封面开始）。`)
