// Construit l'extension dans extension/ : scripts groupés par esbuild, fichiers statiques copiés,
// numéro de version du manifeste repris de package.json (une seule source).
import { build, context } from 'esbuild'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const surveiller = process.argv.includes('--watch')
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))

// Dossier « extension » et non plus « dist » (15/12/2026) : l'identifiant fixe ajouté en 0.9.0 laisse dans
// le navigateur une ancienne fiche sur « dist », et il refuse alors ce dossier à chaque démarrage.
rmSync('extension', { recursive: true, force: true })
mkdirSync('extension')
cpSync('static', 'extension', { recursive: true })
const manifeste = JSON.parse(readFileSync('static/manifest.json', 'utf8'))
writeFileSync('extension/manifest.json', `${JSON.stringify({ ...manifeste, version }, null, 2)}\n`)

const options = {
  entryPoints: ['src/content.ts', 'src/background.ts', 'src/popup.ts', 'src/options.ts'],
  outdir: 'extension',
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
