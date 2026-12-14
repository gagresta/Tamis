import { describe, expect, it } from 'vitest'
import { comparer, doitVerifier, INTERVALLE_MS, INTERVALLES, lireReponse, plusRecente } from '../src/core/version'

const reponse = (tag: string, zip?: string, extra: Record<string, unknown> = {}): unknown => ({
  tag_name: tag,
  html_url: `https://github.com/gagresta/Tamis/releases/tag/${tag}`,
  assets: [{ browser_download_url: zip ?? `https://github.com/gagresta/Tamis/releases/download/${tag}/Tamis-${tag.slice(1)}.zip` }],
  ...extra,
})

describe('comparer', () => {
  it('compare chiffre par chiffre, pas comme du texte', () => {
    expect(comparer('0.10.0', '0.9.0')).toBe(1)
    expect(comparer('0.9.0', '0.10.0')).toBe(-1)
    expect(comparer('1.0.0', '0.99.99')).toBe(1)
    expect(comparer('0.9.0', '0.9.0')).toBe(0)
  })
  it('refuse ce qui n’est pas un numéro 1.2.3', () => {
    for (const x of ['', 'v0.9.0', '0.9', '0.9.0-beta', '1.2.3.4', 'abc', '99999.0.0', ' 0.9.0']) expect(comparer(x, '0.9.0'), x).toBeNull()
  })
})

describe('lireReponse', () => {
  it('lit une version publiée de Tamis', () => {
    expect(lireReponse(reponse('v0.9.0'))).toEqual({
      version: '0.9.0',
      zip: 'https://github.com/gagresta/Tamis/releases/download/v0.9.0/Tamis-0.9.0.zip',
      page: 'https://github.com/gagresta/Tamis/releases/tag/v0.9.0',
    })
  })
  it('ignore les réponses vides, cassées ou inattendues', () => {
    for (const x of [null, undefined, 42, 'texte', [], {}, { tag_name: 3 }, { tag_name: 'v0.9.0' }, { tag_name: 'v0.9.0', assets: 'x' }]) {
      expect(lireReponse(x)).toBeNull()
    }
  })
  it('ignore les brouillons et les préversions', () => {
    expect(lireReponse(reponse('v0.9.0', undefined, { draft: true }))).toBeNull()
    expect(lireReponse(reponse('v0.9.0', undefined, { prerelease: true }))).toBeNull()
  })
  it('refuse un numéro mal formé', () => {
    for (const tag of ['0.9.0', 'v0.9', 'v0.9.0-rc1', 'v0.9.0<script>', 'v../../0.9.0']) expect(lireReponse(reponse(tag)), tag).toBeNull()
  })
  it('ne télécharge jamais un fichier hors du dépôt de Tamis', () => {
    for (const zip of [
      'https://evil.example/Tamis-0.9.0.zip',
      'http://github.com/gagresta/Tamis/releases/download/v0.9.0/Tamis-0.9.0.zip',
      'https://github.com/autre/Tamis/releases/download/v0.9.0/Tamis-0.9.0.zip',
      'https://github.com/gagresta/Tamis/releases/download/v0.9.0/Tamis-0.9.0.exe',
      'https://github.com/gagresta/Tamis/releases/download/v0.9.0/Tamis-0.8.0.zip',
      'javascript:alert(1)',
    ]) expect(lireReponse(reponse('v0.9.0', zip)), zip).toBeNull()
  })
})

describe('doitVerifier', () => {
  const t0 = 1_800_000_000_000
  it('vérifie la première fois puis une fois par jour', () => {
    expect(doitVerifier(null, t0)).toBe(true)
    expect(doitVerifier(t0, t0 + 1000)).toBe(false)
    expect(doitVerifier(t0, t0 + INTERVALLE_MS - 1)).toBe(false)
    expect(doitVerifier(t0, t0 + INTERVALLE_MS)).toBe(true)
  })
  it('suit la fréquence choisie : semaine et mois', () => {
    expect(doitVerifier(t0, t0 + 6 * INTERVALLE_MS, 'semaine')).toBe(false)
    expect(doitVerifier(t0, t0 + INTERVALLES.semaine, 'semaine')).toBe(true)
    expect(doitVerifier(t0, t0 + 29 * INTERVALLE_MS, 'mois')).toBe(false)
    expect(doitVerifier(t0, t0 + INTERVALLES.mois, 'mois')).toBe(true)
    expect(doitVerifier(null, t0, 'mois')).toBe(true)
  })
  it('une date future ou invalide ne bloque pas la vérification', () => {
    expect(doitVerifier(t0 + 5 * INTERVALLE_MS, t0)).toBe(true)
    expect(doitVerifier(Number.NaN, t0)).toBe(true)
  })
})

describe('plusRecente', () => {
  const d = lireReponse(reponse('v0.9.0'))
  it('annonce seulement une version plus récente', () => {
    expect(plusRecente('0.8.1', d)?.version).toBe('0.9.0')
    expect(plusRecente('0.9.0', d)).toBeNull()
    expect(plusRecente('0.10.0', d)).toBeNull()
    expect(plusRecente('0.8.1', null)).toBeNull()
  })
})
