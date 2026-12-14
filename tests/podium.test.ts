import { describe, expect, it } from 'vitest'
import { juger, ordreAffichage, podium } from '../src/core/note'
import { nettoyer } from '../src/core/reglages'

// Réglages de référence (14/12/2026) : Full HD, peu de place (3,6 Go visés), 10 Go au plus.
const R = nettoyer({ ecran: '1080', priorite: 'taille', tailleIdeale: 3.6, tailleMax: 10 })
const notes = (lignes: string[]) => lignes.map((l) => juger(l, R).note)

describe('podium : meilleur choix et alternatives', () => {
  const lignes = [
    'Film.1080p.WEB.x264 4.52 Go',
    'Film.1080p.HDLight.x265 3.85 Go',
    'Film.1080p.BluRay.x265 9.6 Go',
    'Film.1080p.WEB.x264 2.91 Go',
    'Film.720p.WEB.x264 1.2 Go',
    'Film.1080p.BluRay.REMUX 30 Go',
  ]
  const n = notes(lignes)
  const p = podium(n, '1080')
  it('le meilleur choix reste celui de la note', () => {
    expect(lignes[p.meilleur]).toContain('3.85')
  })
  it('le plus léger garde la définition : le 720p ne compte pas', () => {
    expect(lignes[p.leger]).toContain('2.91')
  })
  it('la meilleure image reste sous la taille maximum', () => {
    expect(lignes[p.image]).toContain('9.6')
  })
  it('affiche le gagnant, le plus léger, la meilleure image, puis le reste', () => {
    expect(ordreAffichage(n, p).slice(0, 3)).toEqual([p.meilleur, p.leger, p.image])
    expect(new Set(ordreAffichage(n, p)).size).toBe(lignes.length)
  })
})

describe('podium aux limites', () => {
  it('aucune ligne : rien', () => {
    expect(podium([], '1080')).toEqual({ meilleur: -1, leger: -1, image: -1 })
  })
  it('toutes écartées : rien', () => {
    expect(podium([null, null], '1080')).toEqual({ meilleur: -1, leger: -1, image: -1 })
  })
  it('une seule ligne : pas d’alternative', () => {
    expect(podium(notes(['Film.1080p.WEB 3 Go']), '1080')).toEqual({ meilleur: 0, leger: -1, image: -1 })
  })
  it('le gagnant est déjà le plus léger et le plus beau : pas d’alternative', () => {
    const p = podium(notes(['Film.1080p.BluRay.x265 3.5 Go', 'Film.1080p.WEB 4 Go', 'Film.1080p.HDTV 5 Go']), '1080')
    expect(p).toMatchObject({ leger: -1, image: -1 })
  })
  it('taille inconnue : jamais « le plus léger »', () => {
    const p = podium(notes(['Film.1080p.HDLight.x265 3.8 Go', 'Film.1080p.WEB sans taille']), '1080')
    expect(p.leger).toBe(-1)
  })
  it('une ligne trop lourde n’est jamais une alternative', () => {
    const p = podium(notes(['Film.1080p.HDLight.x265 3.8 Go', 'Film.1080p.REMUX 40 Go']), '1080')
    expect(p.image).toBe(-1)
  })
})
