import { describe, expect, it } from 'vitest'
import { ajouterMots, changerExceptions, classer, decouper, motsDe, retirerMot } from '../src/core/mots'
import { DEFAUTS, LIMITES, nettoyer, OCTETS_PAR_CLE, type Reglages, type RegleMot } from '../src/core/reglages'

type Saisie = Partial<Omit<Reglages, 'bloques'>> & { bloques?: (string | RegleMot)[] }
const r = (p: Saisie = {}): Reglages => nettoyer({ ...DEFAUTS, ...p })

describe('decouper', () => {
  it('coupe aux points et aux espaces, garde WEB-DL entier', () => {
    expect(decouper('MULTi.VFF.2160p.WEB-DL.x265-R3D', ['.', ' '])).toEqual(['MULTi', 'VFF', '2160p', 'WEB-DL', 'x265-R3D'])
    expect(decouper('[Film MULTi 1080p WEBRip]', ['.', ' '])).toEqual(['Film', 'MULTi', '1080p', 'WEBRip'])
  })
  it('ignore chiffres seuls, doublons, vides et morceaux trop longs', () => {
    expect(decouper('AC3.5.1..multi.MULTi', ['.'])).toEqual(['AC3', 'multi'])
    expect(decouper('', ['.'])).toEqual([])
    expect(decouper('...', ['.'])).toEqual([])
    expect(decouper(`a.${'x'.repeat(LIMITES.motLongueur + 1)}`, ['.'])).toEqual(['a'])
  })
  it('suit les séparateurs réglés, même spéciaux pour une expression régulière', () => {
    expect(decouper('a_b-c', ['_'])).toEqual(['a', 'b-c'])
    expect(decouper('a]b\\c^d', [']', '\\', '^'])).toEqual(['a', 'b', 'c', 'd'])
    expect(decouper('a\tb\nc', [' '])).toEqual(['a', 'b', 'c'])
  })
  it('garde une injection comme simple texte', () => {
    expect(decouper('<img src=x onerror=alert(1)>', [' '])).toEqual(['img', 'src=x', 'onerror=alert(1'])
  })
})

describe('classer', () => {
  const lignes = ['Film MULTi 1080p CAM', 'Film MULTi 1080p BluRay']
  it('repère déjà présent, autre liste et présent partout', () => {
    const reg = r({ bloques: ['CAM'], preferes: ['VFF'] })
    expect(classer(['cam', 'VFF', 'Film', 'BluRay'], reg, 'bloques', lignes)).toEqual([
      { mot: 'cam', etat: 'present' },
      { mot: 'VFF', etat: 'autreListe' },
      { mot: 'Film', etat: 'partout' },
      { mot: 'BluRay', etat: 'nouveau' },
    ])
  })
  it('« partout » ne vaut ni pour les bonus ni pour une seule ligne', () => {
    expect(classer(['Film'], r(), 'preferes', lignes)[0]!.etat).toBe('nouveau')
    expect(classer(['Film'], r(), 'bloques', ['Film'])[0]!.etat).toBe('nouveau')
    expect(classer(['Film'], r(), 'bloques', [])[0]!.etat).toBe('nouveau')
  })
})

describe('ajouterMots et retirerMot', () => {
  it('ajoute sans doublon et retire de l’autre liste', () => {
    const { reglages, ajoutes } = ajouterMots(r({ bloques: ['CAM'], preferes: ['VFF', 'MULTi'] }), 'bloques', ['cam', 'vff', 'TS2'])
    expect(ajoutes).toEqual(['vff', 'TS2'])
    expect(motsDe(reglages, 'bloques')).toEqual(['CAM', 'vff', 'TS2'])
    expect(reglages.preferes).toEqual(['MULTi'])
  })
  it('respecte la limite', () => {
    const pleine = r({ bloques: Array.from({ length: LIMITES.mots }, (_, i) => `m${i}`) })
    expect(ajouterMots(pleine, 'bloques', ['nouveau']).ajoutes).toEqual([])
  })
  it('garde les exceptions des mots déjà là', () => {
    const avant = r({ bloques: [{ mot: 'HDR', sauf: ['4K'] }] })
    expect(ajouterMots(avant, 'bloques', ['AV1']).reglages.bloques).toEqual([{ mot: 'HDR', sauf: ['4K'] }, { mot: 'AV1', sauf: [] }])
    expect(retirerMot(avant, 'bloques', 'av1').bloques).toEqual([{ mot: 'HDR', sauf: ['4K'] }])
  })
  it('refuse un ajout qui ne tiendrait pas dans le stockage', () => {
    // 20 mots de 40 caractères avec 10 exceptions de 40 : au-delà de 8 Ko.
    const lourd = Array.from({ length: 20 }, (_, i) => ({ mot: `${i}`.padEnd(40, 'm'), sauf: Array.from({ length: 10 }, (_, j) => `${j}`.padEnd(40, 'e')) }))
    const avant = r({ bloques: lourd })
    expect(JSON.stringify(avant.bloques).length).toBeGreaterThan(OCTETS_PAR_CLE)
    expect(ajouterMots(avant, 'bloques', ['nouveau']).ajoutes).toEqual([])
  })
  it('retire sans tenir compte de la casse', () => {
    expect(retirerMot(r({ preferes: ['MULTi', 'VFF'] }), 'preferes', 'multi').preferes).toEqual(['VFF'])
  })
})

describe('changerExceptions', () => {
  const base = r({ bloques: ['HDR', 'CAM'] })
  it('remplace les exceptions du seul mot visé', () => {
    const apres = changerExceptions(base, 'hdr', ['2160p', '4K'])
    expect(apres.bloques).toEqual([{ mot: 'HDR', sauf: ['2160p', '4K'] }, { mot: 'CAM', sauf: [] }])
  })
  it('écarte vides, doublons, le mot lui-même et les morceaux trop longs', () => {
    const apres = changerExceptions(base, 'HDR', ['4K', '4k', ' ', 'hdr', 'x'.repeat(LIMITES.motLongueur + 1), ' UHD '])
    expect(apres.bloques[0]!.sauf).toEqual(['4K', 'UHD'])
  })
  it('plafonne le nombre d’exceptions', () => {
    const apres = changerExceptions(base, 'HDR', Array.from({ length: 50 }, (_, i) => `e${i}`))
    expect(apres.bloques[0]!.sauf).toHaveLength(LIMITES.exceptions)
  })
  it('liste vide : le mot écarte de nouveau toujours', () => {
    expect(changerExceptions(changerExceptions(base, 'HDR', ['4K']), 'HDR', []).bloques[0]!.sauf).toEqual([])
  })
  it('mot inconnu : rien ne change', () => {
    expect(changerExceptions(base, 'AV1', ['4K'])).toEqual(base)
  })
})
