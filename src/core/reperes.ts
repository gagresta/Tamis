import { motsDe } from './classement'
import { CODECS, SOURCES } from './formats'
import { DEFINITIONS } from './note'
import { CATALOGUE, motsDesLangues } from './langues'
import { decouper } from './mots'
import type { Reglages } from './reglages'
import { normaliser } from './texte'

export interface MotRepere {
  mot: string
  /** Nombre de lignes où il apparaît. */
  lignes: number
}

/** Au plus : la fenêtre en montre quatre, le reste derrière « Afficher ». */
export const REPERES_MAX = 30

/** Ce que Tamis comprend déjà dans sa note : inutile de le proposer. */
const CONNUS = new Set(
  [...DEFINITIONS.flatMap(([, mots]) => mots), ...Object.values(CODECS.catalogue).flat(), ...Object.values(SOURCES.catalogue).flat()].map(normaliser),
)

/**
 * Codifications des noms de films et de séries : langues, qualités, codecs, son, HDR
 * (codifications d'usage des noms de versions, relevées le 14/12/2026, complétées des
 * formats de son et des plateformes courants). Les mots repérés servent à régler ces
 * codifications, pas à trier des pseudos.
 */
const VOCABULAIRE = new Set([
  ...Object.values(CATALOGUE).flat(),
  'MULTI', 'VFF', 'VFQ', 'VF2', 'VFI', 'VFB', 'VOF', 'VOA', 'VO', 'VOST', 'VOSTFR', 'SUBFRENCH', 'STFR', 'HC', 'MUET',
  'CAM', 'HDCAM', 'TS', 'TELESYNC', 'TC', 'DVDSCR', 'SCREENER', 'R5', 'MD', 'LD',
  'DVD', 'DVDRIP', 'DVD-R', 'FULL-DVD', 'TVRIP', 'HDTV', 'UHDTV', 'HDRIP', 'BDRIP', 'BRRIP',
  'HDLIGHT', 'UHDLIGHT', 'LIGHT', 'WEB', 'WEB-DL', 'WEBDL', 'WEBRIP', 'BLURAY', 'BLU-RAY', 'REMUX', 'ISO', 'BDMV', 'COMPLETE', '3D', 'IMAX', 'UHD', 'HD',
  'X264', 'X265', 'H264', 'H265', 'H.264', 'H.265', 'HEVC', 'AVC', 'AV1', 'XVID', 'DIVX', '10BIT', '8BIT',
  'HDR', 'HDR10', 'HDR10+', 'DV', 'DOVI', 'SDR', 'HLG',
  'AC3', 'EAC3', 'E-AC3', 'DD', 'DDP', 'DD+', 'DTS', 'DTS-HD', 'DTS-X', 'DTSHD', 'TRUEHD', 'ATMOS', 'AAC', 'FLAC', 'OPUS', 'MP3', 'LPCM', 'PCM',
  'PROPER', 'REPACK', 'EXTENDED', 'UNCUT', 'AMZN', 'NF', 'DSNP', 'ATVP', 'HMAX',
].map(normaliser))

/**
 * Un mot à proposer (14/12/2026, revu le même jour) : une codification connue, ou un mot
 * court mêlant lettres et chiffres (x264, DDP5, 10bit), forme de presque tous les formats.
 * Un mot de lettres seules hors vocabulaire n'est pas proposé : titre (« Green »),
 * interface du site (« Révéler ») ou pseudo (« PseudoDuSite »).
 */
function technique(mot: string): boolean {
  // « @ » et « _ » : noms d'utilisateurs du site (« @PseudoDuSite », « Pseudo_37 », vus le
  // 14/12/2026), pas des formats. Qui découpe aux « _ » l'ajoute aux séparateurs.
  if (/[@_]/.test(mot)) return false
  if (VOCABULAIRE.has(normaliser(mot))) return true
  return mot.length <= 8 && /\p{L}/u.test(mot) && /\d/.test(mot)
}

/**
 * Mots des lignes pas encore réglés, du plus fréquent au moins fréquent : présents sur au
 * moins deux lignes mais pas sur toutes (le titre du film, présent partout, n'aide pas à choisir).
 */
export function motsReperes(textes: readonly string[], r: Reglages): MotRepere[] {
  if (textes.length < 3) return []
  const regles = [
    ...r.bloques.map((x) => x.mot),
    ...r.preferes,
    ...r.ignores,
    ...motsDesLangues(r.langues),
    ...motsDe(r.codecs),
    ...motsDe(r.sources),
  ]
  const exclus = new Set([...regles.map(normaliser), ...CONNUS])
  const compte = new Map<string, MotRepere>()
  for (const texte of textes) {
    const vus = new Set<string>()
    for (const mot of decouper(texte, r.separateurs)) {
      const cle = normaliser(mot)
      if (vus.has(cle) || exclus.has(cle) || !technique(mot)) continue
      vus.add(cle)
      const deja = compte.get(cle)
      if (deja) deja.lignes++
      else compte.set(cle, { mot, lignes: 1 })
    }
  }
  return [...compte.values()]
    .filter((m) => m.lignes >= 2 && m.lignes < textes.length)
    .sort((a, b) => b.lignes - a.lignes || a.mot.localeCompare(b.mot))
    .slice(0, REPERES_MAX)
}
