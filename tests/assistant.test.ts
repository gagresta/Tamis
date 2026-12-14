import { describe, expect, it } from 'vitest'
import { deduire, definitionRetenue, lu, proposer, REPONSES_DEPART, reponsesPropres, type Reponses } from '../src/core/assistant'
import { APPAREILS, LOGICIELS, MARQUES, valeurEn } from '../src/core/materiel'
import { DEFAUTS, nettoyer, QUATRE_K } from '../src/core/reglages'

const rep = (p: Partial<Reponses>): Reponses => reponsesPropres({ ...REPONSES_DEPART, ...p })
const mots = (r: ReturnType<typeof proposer>) => r.bloques.map((x) => x.mot)

describe('données du matériel', () => {
  it('a des marques, des appareils et des logiciels', () => {
    expect(MARQUES.length).toBeGreaterThan(5)
    expect(APPAREILS.length).toBeGreaterThan(5)
    expect(LOGICIELS.length).toBeGreaterThan(4)
  })
  it('chaque marque couvre toutes les années de 2014 à 2026, sans trou ni chevauchement', () => {
    for (const m of MARQUES) {
      for (const plages of [m.hdr10, m.dolbyVision, m.dts, m.truehd]) {
        for (let annee = 2014; annee <= 2026; annee++) {
          expect(plages.filter((x) => annee >= x.de && annee <= x.a), `${m.id} ${annee}`).toHaveLength(1)
        }
      }
    }
  })
  it('chaque matériel nommé cite au moins une source', () => {
    for (const x of [...MARQUES, ...APPAREILS, ...LOGICIELS]) if (x.id !== 'autre' && x.id !== 'tv') expect(x.sources.length, x.id).toBeGreaterThan(0)
  })
  it('hors des années connues : à vérifier', () => {
    expect(valeurEn(MARQUES[0]!.hdr10, 2030)).toBe('a_verifier')
  })
})

describe('télé Full HD de 2014 sans HDR, Plex sur Chromecast', () => {
  // Cas réel servi de référence : Samsung de 2014, Full HD sans HDR, Plex, Chromecast avec Google TV 4K.
  const r = rep({ marque: 'samsung', annee: 2014, definition: '1080', logiciel: 'plex', appareil: 'ccgtv-4k', son: 'tv', langues: [{ id: 'fr-fr' }, { id: 'vo' }] as never, priorite: 'taille', tailleMax: 10, garder: false })
  const c = deduire(r)
  const prop = proposer(r, c, DEFAUTS)
  it('écran Full HD : ni HDR ni Dolby Vision', () => {
    expect(c.ecranHdr).toBe(false)
    expect(c.ecranDv).toBe(false)
  })
  it('écarte HDR et DV sauf en 4K (le serveur convertit), AV1 et images de disque', () => {
    expect(mots(prop)).toEqual(expect.arrayContaining(['CAM', 'HDR', 'DV', 'Dolby Vision', 'AV1', 'ISO', 'BDMV']))
    expect(prop.bloques.find((x) => x.mot === 'HDR')!.sauf).toEqual([...QUATRE_K])
    expect(prop.bloques.find((x) => x.mot === 'AV1')!.sauf).toEqual([])
  })
  it('aucun format audio écarté : Plex convertit le son', () => {
    expect(mots(prop)).not.toEqual(expect.arrayContaining(['DTS']))
    expect(mots(prop)).not.toContain('TrueHD')
  })
  it('français de France puis version originale, Full HD, peu de place, 10 Go', () => {
    // Les langues ont leur réglage : plus de mots de langue en bonus.
    expect(prop.preferes).toEqual([])
    expect(prop.langues.map((l) => l.id)).toEqual(['fr-fr', 'vo'])
    expect(prop.langues[1]!.mots).toContain('MULTi')
    expect(prop).toMatchObject({ ecran: '1080', priorite: 'taille', tailleMax: 10, tailleIdeale: 3.6 })
  })
})

describe('autres installations', () => {
  it('Kodi + Shield + télé Samsung 2018 4K + barre DTS : DTS et TrueHD bloqués par la télé', () => {
    const r = rep({ marque: 'samsung', annee: 2018, definition: '2160', logiciel: 'kodi', appareil: 'shield-2019', son: 'barreDts', garder: false })
    const c = deduire(r)
    expect(c).toMatchObject({ ecranHdr: true, ecranDv: false, iso: true, dts: false, truehd: false, ac3: true })
    const m = mots(proposer(r, c, DEFAUTS))
    expect(m).toEqual(expect.arrayContaining(['DV', 'DTS', 'TrueHD', 'AV1']))
    expect(m).not.toContain('HDR')
    expect(m).not.toContain('ISO')
    // Sans serveur qui convertit, pas d'exception 4K.
    expect(proposer(r, c, DEFAUTS).bloques.find((x) => x.mot === 'DV')!.sauf).toEqual([])
  })
  it('ampli home cinéma : tout le son passe', () => {
    const c = deduire(rep({ appareil: 'shield-2019', son: 'ampli', logiciel: 'kodi' }))
    expect([c.ac3, c.eac3, c.dts, c.truehd]).toEqual([true, true, true, true])
  })
  it('Apple TV décode DTS et TrueHD lui-même', () => {
    const c = deduire(rep({ appareil: 'appletv-4k-3', son: 'tv', logiciel: 'infuse' }))
    expect(c.dts).toBe(true)
    expect(c.truehd).toBe(true)
  })
  it('lecteur Full HD sur écran 4K : écran retenu Full HD', () => {
    expect(definitionRetenue(rep({ definition: '2160', appareil: 'ccgtv-hd' }))).toBe('1080')
    expect(definitionRetenue(rep({ definition: '720', appareil: 'ccgtv-hd' }))).toBe('720')
  })
  it('« à vérifier » compte comme non lu', () => {
    expect(lu('a_verifier')).toBe(false)
    const r = rep({ marque: 'autre', appareil: 'autre', logiciel: 'autre', garder: false })
    expect(mots(proposer(r, deduire(r), DEFAUTS))).toEqual(expect.arrayContaining(['HDR', 'AV1', 'ISO', 'DTS', 'TrueHD']))
  })
  it('garde les mots actuels, sans doublon', () => {
    const actuels = nettoyer({ ...DEFAUTS, bloques: ['CAM', 'R5'], preferes: ['VFF', 'x265'] })
    // Français de France choisi : VFF devient un mot de langue et quitte les bonus.
    const r = rep({ garder: true, langues: [{ id: 'fr-fr' }] as never })
    const prop = proposer(r, deduire(r), actuels)
    expect(mots(prop).filter((m) => m === 'CAM')).toHaveLength(1)
    expect(mots(prop)).toContain('R5')
    expect(prop.preferes).toEqual(['x265'])
  })
  it('ne touche ni aux sites, ni aux séparateurs, ni à l’effet', () => {
    const actuels = nettoyer({ ...DEFAUTS, sites: ['a.com'], separateurs: ['_'], effet: 'cacher', trier: false })
    const r = rep({})
    expect(proposer(r, deduire(r), actuels)).toMatchObject({ sites: ['a.com'], separateurs: ['_'], effet: 'cacher', trier: false })
  })
})

describe('reponsesPropres', () => {
  it('remplace les valeurs inconnues ou abîmées', () => {
    const r = reponsesPropres({ marque: '<x>', annee: 1990, definition: '8K' as never, son: 'x' as never, tailleMax: -1, langues: [{ id: 'zz' }, '<script>'] as never })
    expect(r).toMatchObject({ marque: 'autre', annee: REPONSES_DEPART.annee, definition: '2160', son: 'tv', tailleMax: null, langues: [] })
  })
})

describe('noms du matériel (14/12/2026)', () => {
  // « Chromecast avec Google TV » s'affichait tel quel en anglais : un nom qui change selon la
  // langue va dans les dictionnaires, la donnée ne garde que les noms de marque.
  it('aucun mot français dans les noms de marques, logiciels et appareils', () => {
    const noms = [...MARQUES, ...LOGICIELS, ...APPAREILS].map((x) => x.nom).filter(Boolean)
    expect(noms.length).toBeGreaterThan(10)
    for (const n of noms) expect(n, n).not.toMatch(/\b(avec|sans|gén|génération|télé|appli)\b|é|è/i)
  })
})
