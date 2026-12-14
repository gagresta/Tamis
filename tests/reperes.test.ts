import { describe, expect, it } from 'vitest'
import { motsReperes } from '../src/core/reperes'
import { nettoyer } from '../src/core/reglages'

const lignes = [
  'The.Green.Mile.1999.MULTi.VFF.1080p.WEB.x264.AC3 4.52 Go Révéler',
  'The.Green.Mile.1999.VFF.1080p.HDLight.x265.AAC 3.85 Go Révéler',
  'The.Green.Mile.1999.MULTi.1080p.BluRay.x264.AC3 9.6 Go Révéler',
  'The.Green.Mile.1999.VOSTFR.1080p.WEB.x265.AAC.10bit 2.91 Go Révéler',
]

describe('mots repérés', () => {
  const r = nettoyer({})
  const mots = motsReperes(lignes, r).map((m) => m.mot)
  it('propose les mots techniques présents sur plusieurs lignes, du plus fréquent au moins fréquent', () => {
    expect(mots.slice(0, 2).sort()).toEqual(['AAC', 'AC3'].sort())
    expect(mots).toContain('MULTi')
  })
  it('ignore le titre, l’interface du site et ce que Tamis comprend déjà', () => {
    // x264 et x265 sont des codecs de la liste depuis le 14/12/2026 : Tamis les comprend.
    for (const m of ['Green', 'Mile', 'Révéler', 'Go', '1080p', 'x264', 'x265', 'WEB', 'BluRay', 'HDLight']) expect(mots).not.toContain(m)
  })
  it('ignore un mot présent sur une seule ligne', () => {
    expect(mots).not.toContain('10bit')
  })
  it('compte les lignes, pas les répétitions', () => {
    expect(motsReperes(lignes, r).find((m) => m.mot === 'AC3')?.lignes).toBe(2)
  })
  it('ignore les mots réglés, ceux des langues choisies et les mots ignorés', () => {
    const regle = nettoyer({ bloques: [{ mot: 'x264', sauf: [] }], preferes: ['aac'], ignores: ['AC3'], langues: [{ id: 'fr-fr' }, { id: 'vo' }] })
    const m = motsReperes(lignes, regle).map((x) => x.mot)
    for (const x of ['x264', 'AAC', 'AC3', 'MULTi', 'VFF', 'VOSTFR']) expect(m).not.toContain(x)
  })
})

describe('mots repérés aux limites', () => {
  const r = nettoyer({})
  it('moins de trois lignes : rien à comparer', () => {
    expect(motsReperes([], r)).toEqual([])
    expect(motsReperes(lignes.slice(0, 2), r)).toEqual([])
  })
  it('les noms d’utilisateurs du site ne sont pas proposés (@, _)', () => {
    const avecNoms = lignes.map((l, i) => `${l} @PseudoDuSite Pseudo_37 ${i}`)
    const m = motsReperes(avecNoms.slice(0, 3).concat(lignes[3]!), r).map((x) => x.mot)
    expect(m).not.toContain('@PseudoDuSite')
    expect(m).not.toContain('Pseudo_37')
  })
  it('un mot présent sur toutes les lignes n’aide pas à choisir', () => {
    expect(motsReperes(lignes, r).map((m) => m.mot)).not.toContain('1999')
    expect(motsReperes(['A.DTS 1 Go', 'B.DTS 2 Go', 'C.DTS 3 Go'], r)).toEqual([])
  })
  it('injection et texte énorme : simple texte, liste plafonnée', () => {
    const enorme = Array.from({ length: 50 }, (_, i) => `<script>.XX${i}A.YY${i}B 1 Go`)
    const res = motsReperes([...enorme, ...enorme], r)
    expect(res.length).toBeLessThanOrEqual(30)
    expect(res.every((m) => typeof m.mot === 'string')).toBe(true)
  })
})

describe('mots repérés : seulement des codifications (14/12/2026)', () => {
  const r = nettoyer({})
  const base = [
    'Film.MULTi.1080p.WEB.TrueHD.DDP5 3 Go PseudoDuSite Joli',
    'Film.VFF.1080p.WEB.TrueHD.DDP5 4 Go PseudoDuSite Joli',
    'Film.VFF.720p.WEB.AAC 2 Go Ronron Joli',
    'Film.VFF.720p.WEB.AAC 2 Go Ronron Autre',
  ]
  const m = motsReperes(base, r).map((x) => x.mot)
  it('propose les codifications connues et les formats lettres + chiffres', () => {
    for (const x of ['TrueHD', 'DDP5', 'AAC']) expect(m).toContain(x)
  })
  it('écarte les pseudos et mots de lettres seules hors vocabulaire, même avec des capitales', () => {
    for (const x of ['PseudoDuSite', 'Ronron', 'Joli']) expect(m).not.toContain(x)
  })
  it('un mot long avec chiffres n’est pas pris pour un format', () => {
    const longs = ['A.Pseudo2024xyz 1 Go', 'B.Pseudo2024xyz 2 Go', 'C 3 Go']
    expect(motsReperes(longs, r).map((x) => x.mot)).not.toContain('Pseudo2024xyz')
  })
})
