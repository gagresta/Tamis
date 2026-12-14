import { describe, expect, it } from 'vitest'
import { DEFAUTS, nettoyer } from '../src/core/reglages'
import { exporter, lireImport, nomFichier, TAILLE_MAX_OCTETS } from '../src/core/sauvegarde'

const DATE = new Date('2026-12-14T10:30:00Z')
const MES_REGLAGES = nettoyer({
  ...DEFAUTS,
  sites: ['exemple.com'],
  preferes: ['MULTi', 'VFF'],
  priorite: 'taille',
  tailleMax: 10,
})

describe('export puis import', () => {
  it('rend exactement les mêmes réglages', () => {
    expect(lireImport(exporter(MES_REGLAGES, DATE))).toEqual({ ok: true, reglages: MES_REGLAGES })
  })
  it('nomme le fichier avec la date', () => {
    expect(nomFichier(DATE)).toBe('tamis-reglages-2026-12-14.json')
  })
})

describe('lireImport refuse', () => {
  it.each([
    ['', 'json'],
    ['pas du json', 'json'],
    ['null', 'format'],
    ['42', 'format'],
    ['[]', 'format'],
    ['{}', 'format'],
    ['{"application":"autre","format":1,"reglages":{}}', 'format'],
    ['{"application":"tamis","format":1}', 'format'],
    ['{"application":"tamis","format":1,"reglages":"x"}', 'format'],
    ['{"application":"tamis","reglages":{}}', 'version'],
    ['{"application":"tamis","format":99,"reglages":{}}', 'version'],
  ])('%s → %s', (texte, erreur) => {
    expect(lireImport(texte)).toEqual({ ok: false, erreur })
  })
  it('un fichier trop gros', () => {
    expect(lireImport(' '.repeat(TAILLE_MAX_OCTETS + 1))).toEqual({ ok: false, erreur: 'taille' })
  })
})

describe('lireImport nettoie', () => {
  it('écarte les valeurs invalides et ignore les champs inconnus', () => {
    const texte = JSON.stringify({
      application: 'tamis',
      format: 1,
      inconnu: true,
      reglages: { sites: ['<script>', 'bon-site.fr'], bloques: ['CAM', 42, 'cam'], ecran: '8K', tailleMax: -5, pirate: 'x' },
    })
    const r = lireImport(texte)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.reglages.sites).toEqual(['bon-site.fr'])
    expect(r.reglages.bloques).toEqual([{ mot: 'CAM', sauf: [] }])
    expect(r.reglages.ecran).toBe('1080')
    expect(r.reglages.tailleMax).toBeNull()
    expect(r.reglages).not.toHaveProperty('pirate')
  })
})

describe('fichier fourni config/exemple-tele-full-hd-plex.json', () => {
  it('s’importe tel quel, sans rien perdre', async () => {
    const { readFileSync } = await import('node:fs')
    const texte = readFileSync('config/exemple-tele-full-hd-plex.json', 'utf8')
    const r = lireImport(texte)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.reglages).toEqual(JSON.parse(texte).reglages)
    expect(r.reglages).toMatchObject({ ecran: '1080', priorite: 'taille', tailleMax: 10, tailleIdeale: 3.6, preferes: [] })
    expect(r.reglages.langues.map((l) => l.id)).toEqual(['fr-fr', 'vo'])
  })
})
