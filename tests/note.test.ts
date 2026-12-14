import { describe, expect, it } from 'vitest'
import { analyser, classement, juger, meilleure, noter, pointsDefinition, regleEcarte, tailleConseillee } from '../src/core/note'
import { normaliser } from '../src/core/texte'
import { DEFAUTS, nettoyer, reglesIllisibles, type Reglages, type RegleMot } from '../src/core/reglages'

type Saisie = Partial<Omit<Reglages, 'bloques'>> & { bloques?: (string | RegleMot)[] }
// Comme dans les réglages : changer d'écran ou de priorité reprend la taille conseillée.
const r = (p: Saisie = {}): Reglages =>
  nettoyer({ ...DEFAUTS, tailleIdeale: tailleConseillee(p.ecran ?? DEFAUTS.ecran, p.priorite ?? DEFAUTS.priorite), ...p })

// Lignes de la capture d'écran du 14/12/2026 (noms abrégés).
const CAPTURE = [
  'Film MULTi HDLight 1080p MULTi VFF 3.85 Go',
  'Film MULTi 1080p WEBRip x264 AC3.5.1.mkv WEB 1080p MULTi VFF 4.52 Go',
  'Film MULTi-VF2.1080p.BluRay.x264-PopHD.mkv HDLight 1080p MULTi VFF 5.16 Go',
  'Film MULTi VF2 1080p BluRay HDR10 AC3 x265 Blu-Ray 1080p / x265 MULTi VF2 9.57 Go',
  'Film MULTi VFF AC3 BluRay 1080p x265-R3D Blu-Ray 1080p MULTi VFF 10.36 Go',
  'Film.MULTi.VFF.2160p.BLURAY.4KLight.DV.HDR UHDLight 2160p / x265 MULTi VFF 10.82 Go',
  'Film.MULTi.COMPLETE.BLURAY-OARUS Full ISO 1080p MULTi VFF 43.05 Go',
  'Film.MULTi.VFF.4K.UHD.BluRay.REMUX REMUX BLURAY 2160p MULTi VFF 79.28 Go',
]

describe('analyser', () => {
  const L = DEFAUTS
  it('reconnaît définition, source, codec et HDR', () => {
    const a = analyser(CAPTURE[5]!, L)
    expect(a).toMatchObject({ definition: 2160, hdr: true })
    expect(a.source?.element.id).toBe('light')
    expect(a.codec).toMatchObject({ mot: 'x265', rang: 0 })
    expect(a.tailleGo).toBeCloseTo(10.82)
  })
  it('distingue remux (disque complet compris), web et webrip', () => {
    // Depuis le 14/12/2026, le disque complet est rangé avec le remux.
    expect(analyser(CAPTURE[6]!, L).source?.element.id).toBe('remux')
    expect(analyser(CAPTURE[7]!, L).source?.element.id).toBe('remux')
    expect(analyser('Film WEB-DL 1080p', L).source?.element.id).toBe('web')
    expect(analyser('Film WEBRip 720p', L).source?.element.id).toBe('webrip')
  })
  it('reste neutre sur un texte vide', () => {
    expect(analyser('', { ...L, preferes: ['VFF'] })).toEqual({ definition: null, source: null, codec: null, hdr: false, bonus: [], tailleGo: null })
  })
})

// Anciens formats en dur, devenus des mots (14/12/2026) : mêmes lignes écartées qu'avant.
const ANCIENS = reglesIllisibles(['hdrSans4k', 'av1', 'disque'])
const avecAnciens = (p: Saisie = {}): Reglages => r({ ...p, bloques: [...DEFAUTS.bloques, ...ANCIENS, ...(p.bloques ?? [])] })

describe('mots avec exceptions', () => {
  const hdr: RegleMot = { mot: 'HDR', sauf: ['2160p', '4K', 'UHD'] }
  it('écarte le mot quand aucune exception n’est là', () => {
    expect(regleEcarte(normaliser('Film HDR 1080p'), hdr)).toBe(true)
    expect(regleEcarte(normaliser('Film HDR 7 Go'), hdr)).toBe(true)
  })
  it('laisse passer quand une exception est là', () => {
    expect(regleEcarte(normaliser('Film 2160p HDR'), hdr)).toBe(false)
    expect(regleEcarte(normaliser('Film.4K.HDR'), hdr)).toBe(false)
  })
  it('mot absent : rien', () => {
    expect(regleEcarte(normaliser('Film 1080p'), hdr)).toBe(false)
    expect(regleEcarte(normaliser(''), hdr)).toBe(false)
  })
  it('les anciens formats donnent les mêmes résultats', () => {
    const reg = avecAnciens()
    expect(juger(CAPTURE[3]!, reg).mots).toEqual(['HDR10'])
    expect(juger('Film DV 1080p 5 Go', reg).mots).toEqual(['DV'])
    expect(juger(CAPTURE[5]!, reg).mots).toEqual([])
    expect(juger('Film 1080p AV1 3 Go', reg).mots).toEqual(['AV1'])
    expect(juger(CAPTURE[6]!, reg).mots).toEqual(['ISO', 'COMPLETE BLURAY'])
    expect(juger('Film BDMV 1080p', reg).mots).toEqual(['BDMV'])
  })
})

describe('points', () => {
  it('la définition de l’écran vaut le plus, au-dessus un peu moins, en dessous beaucoup moins', () => {
    expect(pointsDefinition(1080, '1080')).toBe(60)
    expect(pointsDefinition(2160, '1080')).toBe(52)
    expect(pointsDefinition(720, '1080')).toBe(35)
    expect(pointsDefinition(480, '2160')).toBe(5)
    expect(pointsDefinition(null, '1080')).toBe(30)
  })
  it('taille idéale selon écran et priorité, ou celle choisie', () => {
    expect(tailleConseillee('1080', 'equilibre')).toBe(6)
    expect(tailleConseillee('1080', 'taille')).toBe(3.6)
    expect(tailleConseillee('2160', 'qualite')).toBe(25.6)
    expect(tailleConseillee('720', 'taille')).toBe(1.5)
  })
  it('100 Mo de plus coûtent presque rien, le double coûte autant que la moitié', () => {
    const a = noter('Film BluRay 1080p 6 Go', r()).points
    expect(a - noter('Film BluRay 1080p 6.1 Go', r()).points).toBeLessThan(0.5)
    expect(noter('Film BluRay 1080p 12 Go', r()).points).toBe(noter('Film BluRay 1080p 3 Go', r()).points)
  })
  it('un mot bonus ajoute des points sans dépasser trois bonus', () => {
    const sans = noter('Film BluRay 1080p VFF 6 Go', r()).points
    expect(noter('Film BluRay 1080p VFF 6 Go', r({ preferes: ['VFF'] })).points).toBe(sans + 6)
    const quatre = r({ preferes: ['a1', 'b1', 'c1', 'd1'] })
    expect(noter('a1 b1 c1 d1 6 Go', quatre).points - noter('6 Go', quatre).points).toBe(18)
  })
  it('écarte une ligne au-dessus de la taille maximum', () => {
    expect(noter('Film 1080p 25 Go', r({ tailleMax: 20 })).retenue).toBe(false)
    expect(noter('Film 1080p', r({ tailleMax: 20 })).retenue).toBe(true)
  })
})

describe('juger et meilleure, sur la capture', () => {
  const choix = (reg: Reglages) => {
    const v = CAPTURE.map((l) => juger(l, reg))
    return CAPTURE[meilleure(v.map((x) => x.note))]
  }
  it('Full HD, équilibre : le Blu-ray 1080p x265 de 10,36 Go (le Blu-ray HDR 1080p est illisible)', () => {
    expect(choix(avecAnciens())).toContain('10.36 Go')
  })
  it('Full HD, peu de place : le HDLight de 3,85 Go', () => {
    expect(choix(avecAnciens({ priorite: 'taille' }))).toContain('3.85 Go')
  })
  it('Full HD, qualité : le Blu-ray 1080p x265 de 10,36 Go', () => {
    expect(choix(avecAnciens({ priorite: 'qualite' }))).toContain('10.36 Go')
  })
  it('écarte le HDR sans 4K et l’image de disque', () => {
    const v = CAPTURE.map((l) => juger(l, avecAnciens()))
    expect(v[3]!.mots).toEqual(['HDR10'])
    expect(v[6]!.mots).toEqual(['ISO', 'COMPLETE BLURAY'])
    expect(v[3]!.note).toBeNull()
  })
  it('l’interdit l’emporte sur le bonus', () => {
    const v = juger('Film VFF CAM 2 Go', r({ preferes: ['VFF'] }))
    expect(v.mots).toEqual(['CAM'])
    expect(v.note).toBeNull()
  })
  it('meilleure : -1 sans ligne retenue, la plus petite à égalité', () => {
    expect(meilleure([])).toBe(-1)
    expect(meilleure([null, null])).toBe(-1)
    const a = noter('Film 1080p BluRay 12 Go', r())
    const b = noter('Film 1080p BluRay 3 Go', r())
    expect(meilleure([a, b])).toBe(1)
  })
})

describe('classement', () => {
  const reg = avecAnciens({ priorite: 'taille', tailleMax: 10 })
  const v = CAPTURE.map((l) => juger(l, reg))
  const ordre = classement(v.map((x) => x.note))
  it('commence par le meilleur choix', () => {
    expect(ordre[0]).toBe(meilleure(v.map((x) => x.note)))
    expect(CAPTURE[ordre[0]!]).toContain('3.85 Go')
  })
  it('retenues par points décroissants, puis trop lourdes, puis écartées', () => {
    const notes = ordre.map((i) => v[i]!.note)
    const retenues = notes.filter((n) => n?.retenue)
    expect(retenues.map((n) => n!.points)).toEqual([...retenues.map((n) => n!.points)].sort((a, b) => b - a))
    const groupes = notes.map((n) => (n === null ? 2 : n.retenue ? 0 : 1))
    expect(groupes).toEqual([...groupes].sort((a, b) => a - b))
    expect(groupes.filter((g) => g === 1)).toHaveLength(3) // 10,36 Go, 10,82 Go et le Remux de 79,28 Go
  })
  it('garde tout le monde, sans doublon', () => {
    expect([...ordre].sort((a, b) => a - b)).toEqual(CAPTURE.map((_, i) => i))
  })
  it('liste vide ou toutes écartées : ordre du site', () => {
    expect(classement([])).toEqual([])
    expect(classement([null, null, null])).toEqual([0, 1, 2])
  })
})

describe('langues classées (14/12/2026)', () => {
  const lignes = ['Film.MULTi.VFF.1080p.WEB 4.5 Go', 'Film.VFF.1080p.WEB 4.5 Go', 'Film.VOSTFR.1080p.WEB 4.5 Go', 'Film.MULTi.VFQ.1080p.WEB 4.5 Go']
  const reg = r({ langues: [{ id: 'fr-fr' }, { id: 'vo' }] as never })
  const points = lignes.map((l) => noter(l, reg).points)
  it('MULTi VFF devant VFF seul, devant VOSTFR', () => {
    expect(points[0]).toBeGreaterThan(points[1]!)
    expect(points[1]).toBeGreaterThan(points[2]!)
  })
  it('MULTi VFQ ne vaut que la version originale', () => {
    expect(points[3]).toBe(points[2])
  })
  it('sans langue choisie, aucun point de langue', () => {
    const neutre = lignes.map((l) => noter(l, r()).points)
    expect(new Set(neutre).size).toBe(1)
  })
  it('donne le mot trouvé pour l’explication', () => {
    expect(noter(lignes[0]!, reg).langues).toEqual(['VFF', 'MULTi'])
  })
  it('points par rang : 18, 8 puis 4', () => {
    const trois = r({ langues: [{ id: 'de' }, { id: 'en' }, { id: 'vo' }] as never })
    const base = noter('Film.1080p.WEB 4.5 Go', trois).points
    expect(noter('Film.GERMAN.1080p.WEB 4.5 Go', trois).points - base).toBe(18)
    expect(noter('Film.ENGLISH.1080p.WEB 4.5 Go', trois).points - base).toBe(8)
    expect(noter('Film.VO.1080p.WEB 4.5 Go', trois).points - base).toBe(4)
  })
  it('langue « autre » : ses propres mots, son propre nom', () => {
    const autre = r({ langues: [{ id: 'autre-1', nom: 'Breton', mots: ['BZH'] }] as never })
    expect(noter('Film.BZH.1080p 3 Go', autre).langues).toEqual(['BZH'])
  })
  it('MULTi ajouté à sa propre langue : MULTi seul compte pour elle', () => {
    const multi = r({ langues: [{ id: 'fr-fr', mots: ['VFF', 'MULTi'] }, { id: 'vo', mots: ['VO', 'MULTi'] }] as never })
    expect(noter('Film.MULTi.1080p 3 Go', multi).langues).toEqual(['MULTi', 'MULTi'])
  })
})
