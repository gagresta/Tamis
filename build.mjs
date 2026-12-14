// Construit l'extension dans dist/ : scripts groupés par esbuild, fichiers statiques copiés,
// numéro de version du manifeste repris de package.json (une seule source).
import { build, context } from 'esbuild'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const surveiller = process.argv.includes('--watch')
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))

rmSync('dist', { recursive: true, force: true })
mkdirSync('dist')
cpSync('static', 'dist', { recursive: true })
const manifeste = JSON.parse(readFileSync('static/manifest.json', 'utf8'))
writeFileSync('dist/manifest.json', `${JSON.stringify({ ...manifeste, version }, null, 2)}\n`)

const options = {
  entryPoints: ['src/content.ts', 'src/background.ts', 'src/popup.ts', 'src/options.ts'],
  outdir: 'dist',
  bundle: true,
  // IIFE : un script de page enregistré ne peut pas être un module.
  format: 'iife',
  target: 'chrome116',
  minify: !surveiller,
  sourcemap: surveiller ? 'inline' : false,
  logLevel: 'info',
}

if (surveiller) await (await context(options)).watch()
else await build(options)
