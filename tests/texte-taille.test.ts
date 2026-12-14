import { describe, expect, it } from 'vitest'
import { contientMot, motsTrouves, normaliser } from '../src/core/texte'
import { lireTailleGo, TAILLE_PRESENTE } from '../src/core/taille'

describe('normaliser et contientMot', () => {
  it('ignore casse, accents et ponctuation', () => {
    expect(normaliser('  Écran.MULTi-VFF  ')).toBe('ecran multi vff')
    expect(normaliser('')).toBe('')
  })
  it('ne trouve que des mots entiers', () => {
    const n = normaliser('Film - CAMERA TSA')
    expect(contientMot(n, 'CAM')).toBe(false)
    expect(contientMot(n, 'TS')).toBe(false)
    expect(contientMot(normaliser('Film - CAM'), 'cam')).toBe(true)
  })
  it('trouve un mot composé, quelle que soit la ponctuation', () => {
    expect(contientMot(normaliser('Film.2025.WEB-DL.1080p'), 'WEB-DL')).toBe(true)
    expect(contientMot(normaliser('Film WEB DL'), 'web-dl')).toBe(true)
  })
  it('refuse un mot vide ou fait de ponctuation', () => {
    expect(contientMot('film', '')).toBe(false)
    expect(contientMot('film', '...')).toBe(false)
  })
  it('liste les mots trouvés dans l’ordre de la liste', () => {
    expect(motsTrouves('a.CAM.TS', ['TS', 'X', 'CAM'])).toEqual(['TS', 'CAM'])
  })
})

describe('lireTailleGo', () => {
  it.each([
    ['3.85 Go', 3.85],
    ['4,80 GB', 4.8],
    ['681 MB', 681 / 1024],
    ['1 To', 1024],
    ['2.5GiB', 2.5],
  ])('%s', (texte, go) => expect(lireTailleGo(texte)).toBeCloseTo(go, 5))
  it('prend la dernière taille de la ligne', () => {
    expect(lireTailleGo('Film 4GB edition — 9.57 Go')).toBeCloseTo(9.57)
  })
  it('rend null sans taille, avec zéro ou une unité collée à un mot', () => {
    expect(lireTailleGo('x265 1080p AC3.5.1.mkv')).toBeNull()
    expect(lireTailleGo('0 Go')).toBeNull()
    expect(lireTailleGo('12 GBR')).toBeNull()
    expect(lireTailleGo('')).toBeNull()
  })
  it('TAILLE_PRESENTE reconnaît une taille', () => {
    expect(TAILLE_PRESENTE.test('— 73.94 GB')).toBe(true)
    expect(TAILLE_PRESENTE.test('Taille')).toBe(false)
  })
})
