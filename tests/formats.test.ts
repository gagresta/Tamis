import { describe, expect, it } from 'vitest'
import { elementsPropres } from '../src/core/classement'
import { CODECS, codecsDepart, pointsCodec, pointsSource, SOURCES, sourcesDepart, trouverCodec, trouverSource } from '../src/core/formats'
import { analyser, classement, noter } from '../src/core/note'
import { DEFAUTS, nettoyer } from '../src/core/reglages'
import { normaliser } from '../src/core/texte'

const n = normaliser

describe('codecs et sources : reconnaissance (14/12/2026)', () => {
  it('reconnaît chaque codec sous ses écritures courantes', () => {
    const c = codecsDepart()
    expect(trouverCodec(n('Film.1080p.HEVC'), c)?.element.id).toBe('h265')
    expect(trouverCodec(n('Film 1080p H.264'), c)?.element.id).toBe('h264')
    expect(trouverCodec(n('Film.AVC.1080p'), c)?.element.id).toBe('h264')
    expect(trouverCodec(n('Film AV1'), c)?.element.id).toBe('av1')
    expect(trouverCodec(n('Film 1080p'), c)).toBeNull()
    expect(trouverCodec(n(''), c)).toBeNull()
  })
  it('un codec retiré de la liste ne compte plus', () => {
    expect(trouverCodec(n('Film x264'), codecsDepart().filter((e) => e.id !== 'h264'))).toBeNull()
  })
  it('le rang suit l’ordre choisi par l’utilisateur', () => {
    const c = elementsPropres([{ id: 'h264' }, { id: 'h265' }], CODECS)
    expect(trouverCodec(n('Film x264'), c)?.rang).toBe(0)
    expect(trouverCodec(n('Film x265'), c)?.rang).toBe(1)
  })
  it('la source la plus précise gagne, quel que soit l’ordre choisi', () => {
    const s = elementsPropres([{ id: 'bluray' }, { id: 'light' }, { id: 'web' }, { id: 'webrip' }], SOURCES)
    expect(trouverSource(n('Film.2160p.BLURAY.4KLight'), s)?.element.id).toBe('light')
    expect(trouverSource(n('Film.1080p.WEBRip.WEB'), s)?.element.id).toBe('webrip')
  })
  it('une source ajoutée par l’utilisateur passe avant le catalogue', () => {
    const s = [{ id: 'autre-1', nom: 'Blu-ray 3D', mots: ['3D'] }, ...sourcesDepart()]
    expect(trouverSource(n('Film.3D.BluRay.1080p'), s)?.element.id).toBe('autre-1')
    expect(trouverSource(n('Film.BluRay.1080p'), s)?.element.id).toBe('bluray')
  })
  it('« TS » reste un mot entier : « TSA » n’est pas une source', () => {
    expect(trouverSource(n('Film TSA 1080p'), sourcesDepart())).toBeNull()
  })
})

describe('points par rang, aux limites', () => {
  it('sources : 25 puis 3 de moins, jamais négatif', () => {
    expect(pointsSource(0)).toBe(25)
    expect(pointsSource(1)).toBe(22)
    expect(pointsSource(8)).toBe(1)
    expect(pointsSource(9)).toBe(0)
    expect(pointsSource(14)).toBe(0)
  })
  it('codecs : 6, 4, 2 puis rien', () => {
    expect([0, 1, 2, 3, 9].map(pointsCodec)).toEqual([6, 4, 2, 0, 0])
  })
})

describe('listes nettoyées aux limites', () => {
  it('écarte doublons, identifiants inconnus et « autre » sans nom', () => {
    const l = elementsPropres([{ id: 'h264' }, { id: 'h264' }, { id: 'x' }, { id: 'autre-1', nom: '  ' }, { id: 'autre-2', nom: 'VVC', mots: ['VVC'] }, null, 'h265', 42], CODECS)
    expect(l.map((e) => e.id)).toEqual(['h264', 'autre-2'])
  })
  it('plafonne le nombre d’éléments et de mots, refuse un mot trop long', () => {
    const autres = Array.from({ length: 9 }, (_, i) => ({ id: `autre-${i + 1}`, nom: `C${i}`, mots: ['A'] }))
    expect(elementsPropres([...Object.keys(CODECS.catalogue).map((id) => ({ id })), ...autres], CODECS)).toHaveLength(CODECS.max)
    const mots = Array.from({ length: 30 }, (_, i) => `M${i}`).concat(['x'.repeat(41)])
    expect(elementsPropres([{ id: 'autre-1', nom: 'N', mots }], SOURCES)[0]!.mots).toHaveLength(SOURCES.mots)
    expect(elementsPropres([{ id: 'autre-1', nom: 'N', mots: ['x'.repeat(41), '<script>'] }], SOURCES)[0]!.mots).toEqual(['<script>'])
  })
  it('un nom trop long est coupé, pas refusé', () => {
    expect(elementsPropres([{ id: 'autre-1', nom: 'N'.repeat(80), mots: [] }], SOURCES)[0]!.nom).toHaveLength(40)
  })
  it('réglages d’avant cette version : ordre de départ ; liste vide gardée vide ; valeur abîmée → départ', () => {
    expect(nettoyer({}).codecs.map((e) => e.id)).toEqual(['h265', 'h264', 'av1'])
    expect(nettoyer({}).sources.map((e) => e.id)).toEqual(['remux', 'bluray', 'web', 'bdrip', 'light', 'webrip', 'hdtv', 'dvd', 'cam'])
    expect(nettoyer({ codecs: [] }).codecs).toEqual([])
    expect(nettoyer({ sources: 'BluRay' }).sources.map((e) => e.id)).toEqual(sourcesDepart().map((e) => e.id))
    // Mots abîmés (pas une liste) : les mots de départ du codec, plutôt qu'un codec muet.
    expect(nettoyer({ codecs: [{ id: 'h264', mots: 'x264' }] }).codecs).toEqual([{ id: 'h264', mots: [...CODECS.catalogue.h264!] }])
  })
  it('HDR en 4K et fréquence : valeur sûre par défaut', () => {
    expect(nettoyer({}).hdr4k).toBe(true)
    expect(nettoyer({ hdr4k: false }).hdr4k).toBe(false)
    expect(nettoyer({}).frequenceVersion).toBe('semaine')
    expect(nettoyer({ frequenceVersion: 'mois' }).frequenceVersion).toBe('mois')
    expect(nettoyer({ frequenceVersion: 'heure' }).frequenceVersion).toBe('semaine')
  })
})

describe('effet sur le meilleur choix', () => {
  const lignes = ['Film.1080p.BluRay.x265 6 Go', 'Film.1080p.BluRay.x264 6 Go']
  it('par défaut, le x265 passe devant le x264', () => {
    const notes = lignes.map((l) => noter(l, DEFAUTS))
    expect(classement(notes)[0]).toBe(0)
  })
  it('x264 mis en tête : il passe devant', () => {
    const r = nettoyer({ ...DEFAUTS, codecs: [{ id: 'h264' }, { id: 'h265' }] })
    const notes = lignes.map((l) => noter(l, r))
    expect(classement(notes)[0]).toBe(1)
  })
  it('l’ordre des sources change le gagnant', () => {
    const deux = ['Film.1080p.BluRay.x265 6 Go', 'Film.1080p.WEB-DL.x265 6 Go']
    expect(classement(deux.map((l) => noter(l, DEFAUTS)))[0]).toBe(0)
    const r = nettoyer({ ...DEFAUTS, sources: [{ id: 'web' }, { id: 'bluray' }] })
    expect(classement(deux.map((l) => noter(l, r)))[0]).toBe(1)
  })
  it('HDR en 4K : 4 points seulement si le réglage est coché', () => {
    const avec = nettoyer({ ...DEFAUTS, ecran: '2160' })
    const sans = nettoyer({ ...DEFAUTS, ecran: '2160', hdr4k: false })
    const l = 'Film.2160p.BluRay.HDR.x265 16 Go'
    expect(noter(l, avec).qualite - noter(l, sans).qualite).toBe(4)
  })
  it('le résumé garde le mot tel qu’écrit dans la ligne', () => {
    expect(analyser('Film.HEVC.1080p', DEFAUTS).codec?.mot).toBe('HEVC')
  })
})
