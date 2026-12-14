import { describe, expect, it } from 'vitest'
import { idAutreLibre } from '../src/core/classement'
import { CATALOGUE, depuisAnciennes, langueDuCatalogue, languesPropres, LANGUES } from '../src/core/langues'
import { nettoyer } from '../src/core/reglages'

describe('langues : nettoyage aux limites (14/12/2026)', () => {
  it('rien, n’importe quoi : liste vide', () => {
    for (const v of [undefined, null, 'fr', 42, {}, [null, 3, 'x']]) expect(languesPropres(v)).toEqual([])
  })
  it('identifiant inconnu, doublon, plus de trois : écartés', () => {
    const l = languesPropres([{ id: 'zz' }, { id: 'fr-fr' }, { id: 'fr-fr' }, { id: 'en' }, { id: 'de' }, { id: 'it' }])
    expect(l.map((x) => x.id)).toEqual(['fr-fr', 'en', 'de'])
  })
  it('sans mots fournis : mots de départ ; mots fournis : nettoyés (vides, doublons, trop longs, trop nombreux)', () => {
    expect(languesPropres([{ id: 'en' }])[0]!.mots).toEqual([...CATALOGUE.en!])
    const long = 'x'.repeat(LANGUES.motLongueur + 1)
    const mots = languesPropres([{ id: 'en', mots: [' ENG ', 'eng', '', long, 3, ...Array.from({ length: 30 }, (_, i) => `M${i}`)] }])[0]!.mots
    expect(mots[0]).toBe('ENG')
    expect(mots).not.toContain(long)
    expect(mots.length).toBe(LANGUES.mots)
  })
  it('langue « autre » : nom obligatoire, coupé à 40 caractères ; identifiant hors format refusé', () => {
    expect(languesPropres([{ id: 'autre-1', mots: ['A'] }])).toEqual([])
    expect(languesPropres([{ id: 'autre-1', nom: '<b>'.repeat(30), mots: [] }])[0]!.nom).toHaveLength(LANGUES.nomLongueur)
    expect(languesPropres([{ id: 'autre-x', nom: 'A' }, { id: '__proto__', nom: 'A' }, { id: 'constructor' }])).toEqual([])
  })
  it('anciens réglages : préférée et secondaire reprises dans l’ordre', () => {
    expect(depuisAnciennes('vff', 'vo').map((l) => l.id)).toEqual(['fr-fr', 'vo'])
    expect(depuisAnciennes('vfq', 'zz').map((l) => l.id)).toEqual(['fr-qc'])
    expect(nettoyer({ languePreferee: 'vff', langueSecondaire: 'vo' }).langues.map((l) => l.id)).toEqual(['fr-fr', 'vo'])
  })
  it('un mot de langue n’est pas aussi un mot bonus', () => {
    expect(nettoyer({ langues: [{ id: 'fr-fr' }], preferes: ['VFF', 'PROPER'] }).preferes).toEqual(['PROPER'])
    // Même règle pour les codecs et les sources (14/12/2026) : x265 compterait deux fois.
    expect(nettoyer({ preferes: ['x265', 'BluRay', 'PROPER'] }).preferes).toEqual(['PROPER'])
  })
  it('identifiant libre pour « autre » ; catalogue inconnu : rien', () => {
    expect(idAutreLibre([])).toBe('autre-1')
    expect(idAutreLibre([{ id: 'autre-1', nom: 'A', mots: [] }])).toBe('autre-2')
    expect(langueDuCatalogue('zz')).toBeNull()
    expect(langueDuCatalogue('toString')).toBeNull()
  })
})
