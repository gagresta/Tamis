import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CODECS, SOURCES } from '../src/core/formats'
import { IDS_CATALOGUE } from '../src/core/langues'

const lire = (p: string) => readFileSync(p, 'utf8')
const fr = JSON.parse(lire('static/_locales/fr/messages.json')) as Record<string, { message: string }>
const en = JSON.parse(lire('static/_locales/en/messages.json')) as Record<string, { message: string }>

function fichiers(dossier: string, ext: RegExp): string[] {
  return readdirSync(dossier).flatMap((f) => {
    const p = join(dossier, f)
    return statSync(p).isDirectory() ? fichiers(p, ext) : ext.test(f) ? [p] : []
  })
}

// Clés citées en clair dans le code et les pages.
const sources = [...fichiers('src', /\.ts$/), ...fichiers('static', /\.(html|json)$/).filter((f) => !f.includes('_locales'))]
const citees = new Set<string>()
for (const f of sources) {
  const texte = lire(f)
  for (const m of texte.matchAll(/\bt\(\s*'([A-Za-z0-9_]+)'/g)) citees.add(m[1]!)
  for (const m of texte.matchAll(/data-i18n(?:-[a-z-]+)?="([A-Za-z0-9_]+)"/g)) citees.add(m[1]!)
  for (const m of texte.matchAll(/__MSG_([A-Za-z0-9_]+)__/g)) citees.add(m[1]!)
}

// Clés construites dynamiquement (`source_${…}` etc.) : familles complètes attendues.
const familles = [
  ...Object.keys(SOURCES.catalogue).map((s) => `source_${s}`),
  ...Object.keys(CODECS.catalogue).map((c) => `codec_${c}`),
  // Textes de l'éditeur de liste classée, construits à partir du genre (14/12/2026).
  ...['langues', 'codecs', 'sources'].flatMap((g) => ['Ajouter', 'Autre', 'AutreNom', 'AutreNomVide', 'Choisir', 'Max', 'Vide', 'MotsAide', 'MotExemple'].map((s) => `${g}${s}`)),
  ...['jour', 'semaine', 'mois'].map((f) => `frequence_${f}`),
  ...['bloques', 'preferes'].flatMap((l) => [`menu_${l}`, `confTitre_${l}`, `confAide_${l}`, ...['present', 'autreListe', 'partout'].map((e) => `confEtat_${e}_${l}`)]),
  ...['sites', 'bloques', 'preferes', 'separateurs', 'exceptions', 'ignores'].map((l) => `vide_${l}`),
  ...['taille', 'json', 'format', 'version', 'lecture'].map((e) => `importErreur_${e}`),
  ...['ecran', 'lecteur', 'son', 'langue', 'place', 'resume'].map((e) => `etape_${e}`),
  ...IDS_CATALOGUE.map((l) => `langue_${l.replace(/-/g, '_')}`),
  ...['ecranHdr', 'ecranDv', 'lecteurHdr', 'lecteurDv', 'hevc', 'av1', 'iso', 'ac3', 'eac3', 'dts', 'truehd'].flatMap((c) => [`cap_${c}`, `capAide_${c}`]),
]

describe('traductions', () => {
  it('a trouvé des clés à vérifier', () => {
    expect(citees.size).toBeGreaterThan(50)
  })
  it('français et anglais ont les mêmes clés, aucune vide', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort())
    for (const [cle, v] of [...Object.entries(fr), ...Object.entries(en)]) expect(v.message.trim(), cle).not.toBe('')
  })
  it('chaque clé utilisée existe', () => {
    const manquantes = [...citees, ...familles].filter((c) => !(c in fr))
    expect(manquantes).toEqual([])
  })
  it('aucune clé inutilisée', () => {
    const utilisees = new Set([...citees, ...familles])
    expect(Object.keys(fr).filter((c) => !utilisees.has(c))).toEqual([])
  })
  it('les valeurs à substituer sont les mêmes dans les deux langues', () => {
    const subs = (s: string) => [...s.matchAll(/\$\d/g)].map((m) => m[0]).sort()
    for (const cle of Object.keys(fr)) expect(subs(en[cle]!.message), cle).toEqual(subs(fr[cle]!.message))
  })
})
