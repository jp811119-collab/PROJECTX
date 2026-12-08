import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const distDir = join(process.cwd(), 'dist')
const files = []

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(full)
      continue
    }
    const rel = relative(distDir, full).split(sep).join('/')
    if (rel === 'sw.js' || rel === 'sw-assets.js') continue
    files.push(`./${rel}`)
  }
}

if (existsSync(distDir)) {
  walk(distDir)
  files.sort()
  writeFileSync(
    join(distDir, 'sw-assets.js'),
    `self.__AURUM_ASSETS__ = ${JSON.stringify(files, null, 2)}\n`,
  )
  console.log(`[pwa] ${files.length} assets included in the offline shell`)
} else {
  console.warn('[pwa] dist/ not found, skipping precache manifest')
}
