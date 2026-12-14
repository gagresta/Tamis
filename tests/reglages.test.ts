import { describe, expect, it } from 'vitest'
import { DEFAUTS, LIMITES, lireSaisieTaille, motifsSites, nettoyer, normaliserDomaine, QUATRE_K, reglesIllisibles, siteActif, tientDansStockage } from '../src/core/reglages'

describe('normaliserDomaine', () => {
  it.each([
    ['exemple.com', 'exemple.com'],
    ['https://www.Exemple.com/page?x=1', 'exemple.com'],
    ['sous.exemple.co.uk:8080', 'sous.exemple.co.uk'],
    ['192.168.1.10', '192.168.1.10'],
    ['exemple.com.', 'exemple.com'],
  ])('%s → %s', (saisie, attendu) => expect(normaliserDomaine(saisie)).toBe(attendu))
  it.each(['', '   ', 'localhost', 'pas un domaine', '<script>.com', 'javascript:alert(1)', 'a'.repeat(3000), '-x.com', `${'a'.repeat(95)}.com`])(
    'refuse %s',
    (saisie) => expect(normaliserDomaine(saisie)).toBeNull(),
  )
})

describe('siteActif et motifsSites', () => {
  it('couvre le site et ses sous-domaines, pas les voisins', () => {
    expect(siteActif('exemple.com', ['exemple.com'])).toBe(true)
    expect(siteActif('www.exemple.com', ['exemple.com'])).toBe(true)
    expect(siteActif('faux-exemple.com', ['exemple.com'])).toBe(false)
    expect(siteActif('exemple.com', [])).toBe(false)
  })
  it('donne les motifs Chrome', () => {
    expect(motifsSites(['exemple.com', '10.0.0.1'])).toEqual(['*://exemple.com/*', '*://*.exemple.com/*', '*://10.0.0.1/*'])
    expect(motifsSites([])).toEqual([])
  })
})

describe('nettoyer', () => {
  it('rend les défauts pour une valeur absente ou abîmée', () => {
    expect(nettoyer(undefined)).toEqual(DEFAUTS)
    expect(nettoyer('texte')).toEqual(DEFAUTS)
    expect(nettoyer({ effet: 'exploser', ecran: 4, priorite: null, tailleMax: 'x', sites: 'a.com' })).toEqual(DEFAUTS)
  })
  it('écarte doublons, vides, trop longs et non-textes', () => {
    const r = nettoyer({ bloques: ['CAM', 'cam', ' ', 42, 'x'.repeat(LIMITES.motLongueur + 1), '  TS  '] })
    expect(r.bloques).toEqual([{ mot: 'CAM', sauf: [] }, { mot: 'TS', sauf: [] }])
  })
  it('plafonne les listes', () => {
    const r = nettoyer({ bloques: Array.from({ length: 500 }, (_, i) => `m${i}`) })
    expect(r.bloques).toHaveLength(LIMITES.mots)
  })
  it('garde un mot dans une seule liste, l’interdit gagne', () => {
    const r = nettoyer({ bloques: ['VFF'], preferes: ['vff', 'MULTi'] })
    expect(r.preferes).toEqual(['MULTi'])
  })
  it('valide sites, tailles, formats et séparateurs', () => {
    const r = nettoyer({
      sites: ['https://www.a.com/x', 'a.com', 'nul'],
      tailleIdeale: -3,
      tailleMax: 20,
      separateurs: ['_', 'ab', 'a', '1', ''],
    })
    expect(r.sites).toEqual(['a.com'])
    // Valeur abîmée : la taille conseillée pour l'écran et la priorité retenus.
    expect(r.tailleIdeale).toBe(6)
    expect(r.tailleMax).toBe(20)
    expect(r.separateurs).toEqual(['_'])
  })
  it('convertit les formats en dur des versions 0.1 à 0.3 en mots', () => {
    const r = nettoyer({ bloques: ['CAM'], illisibles: ['av1', 'hdrSans4k', 'inconnu'] })
    expect(r.bloques.map((x) => x.mot)).toEqual(['CAM', 'HDR', 'HDR10', 'HDR10Plus', 'DV', 'DoVi', 'Dolby Vision', 'AV1'])
    expect(r.bloques.find((x) => x.mot === 'HDR')!.sauf).toEqual([...QUATRE_K])
    expect(r).not.toHaveProperty('illisibles')
    expect(reglesIllisibles('x')).toEqual([])
    expect(reglesIllisibles([])).toEqual([])
  })
  it('sans liste de mots, la conversion s’ajoute aux mots par défaut', () => {
    expect(nettoyer({ illisibles: ['disque'] }).bloques.map((x) => x.mot)).toEqual(['CAM', 'HDCAM', 'TS', 'TELESYNC', 'TC', 'ISO', 'BDMV', 'COMPLETE BLURAY', 'FULL BLURAY'])
  })
  it('nettoie les exceptions : doublons, vides, le mot lui-même, plafond', () => {
    const r = nettoyer({ bloques: [{ mot: 'HDR', sauf: ['4K', '4k', '', 'hdr', 42, ...Array.from({ length: 30 }, (_, i) => `e${i}`)] }, { mot: 'HDR', sauf: [] }, { sauf: ['x'] }] })
    expect(r.bloques).toHaveLength(1)
    expect(r.bloques[0]!.sauf[0]).toBe('4K')
    expect(r.bloques[0]!.sauf).toHaveLength(LIMITES.exceptions)
  })
  it('lit « barrer » des anciennes versions comme « marquer »', () => {
    expect(nettoyer({ effet: 'barrer' }).effet).toBe('marquer')
    expect(nettoyer({ trier: false }).trier).toBe(false)
  })
  it('tientDansStockage : vrai par défaut, faux au-delà de 8 Ko par clé', () => {
    expect(tientDansStockage(DEFAUTS)).toBe(true)
    const lourd = nettoyer({ bloques: Array.from({ length: 30 }, (_, i) => ({ mot: `m${i}`.padEnd(40, 'x'), sauf: Array.from({ length: 10 }, (_, j) => `e${j}`.padEnd(40, 'y')) })) })
    expect(tientDansStockage(lourd)).toBe(false)
  })
  it('ne laisse jamais la liste des séparateurs vide', () => {
    expect(nettoyer({ separateurs: [] }).separateurs).toEqual(DEFAUTS.separateurs)
  })
})

describe('lireSaisieTaille', () => {
  it.each([
    ['', null], ['6', 6], ['6,5', 6.5], [' 12.25 ', 12.25],
    ['abc', undefined], ['-1', undefined], ['0', undefined], ['99999', undefined], ['1e3', undefined], ['<b>', undefined],
  ])('%s', (saisie, attendu) => expect(lireSaisieTaille(saisie)).toBe(attendu))
})

describe('taille visée toujours renseignée (14/12/2026)', () => {
  it('un ancien réglage vide devient la taille conseillée de son écran et de sa priorité', () => {
    expect(nettoyer({ ecran: '1080', priorite: 'taille', tailleIdeale: null }).tailleIdeale).toBe(3.6)
    expect(nettoyer({ ecran: '2160', priorite: 'equilibre' }).tailleIdeale).toBe(16)
  })
  it('garde une valeur choisie', () => {
    expect(nettoyer({ ecran: '1080', priorite: 'taille', tailleIdeale: 4.2 }).tailleIdeale).toBe(4.2)
  })
  it('par défaut : Full HD, équilibre, 6 Go', () => {
    expect(nettoyer({}).tailleIdeale).toBe(6)
  })
})
