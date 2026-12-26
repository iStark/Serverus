import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
const out = process.argv[2] || '../ui/assets'
mkdirSync(out, { recursive: true })
const result = await build({
  entryPoints: ['editor.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  metafile: true,
  target: 'es2022',
  outfile: join(out, 'editor.js'),
})
const packages = new Set()
for (const file of Object.keys(result.metafile.inputs)) {
  const match = /^node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(file)
  if (match) packages.add(match[1])
}
let notices = ''
for (const pkg of [...packages].sort()) {
  const root = join('node_modules', pkg)
  const license = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENSE-MIT']
    .map((f) => join(root, f))
    .find((f) => existsSync(f))
  if (!license) throw Error(pkg + ' is missing a license')
  notices += pkg + '\n' + readFileSync(license, 'utf8').trim() + '\n\n'
}
writeFileSync(join(out, 'editor-licenses.txt'), notices.trimEnd() + '\n')
