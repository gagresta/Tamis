import { depuisCatalogue, estAutre, type ElementClasse, type Famille } from './classement'
import { contientMot } from './texte'

/**
 * Codecs vidéo et sources (14/12/2026) : listes classées, comme les langues. Chacun range
 * selon son matériel et ses goûts (x264 en tête pour un lecteur qui ne lit pas le HEVC) et
 * ajoute ce qui sortira demain. Mots relevés dans les noms de versions le 14/12/2026.
 */
export const CODECS: Famille = {
  catalogue: {
    h265: ['x265', 'H265', 'H.265', 'HEVC'],
    h264: ['x264', 'H264', 'H.264', 'AVC'],
    av1: ['AV1'],
    vc1: ['VC-1', 'VC1'],
    mpeg2: ['MPEG2', 'MPEG-2'],
    xvid: ['XviD', 'DivX'],
    vp9: ['VP9'],
    h266: ['x266', 'H266', 'H.266', 'VVC'],
  },
  max: 10,
  mots: 15,
  motLongueur: 40,
  nomLongueur: 40,
}

/** Codecs de départ : l'ordre que Tamis suivait avant ce réglage (x265 favorisé). */
export const CODECS_DEPART = ['h265', 'h264', 'av1'] as const

/** Points par rang : 1er +6, 2e +4, 3e +2 ; un codec plus bas ne compte plus. */
export const POINTS_CODEC = [6, 4, 2] as const

/**
 * « Remux » regroupe le disque complet (ISO, BDMV) : même image, et l'image de disque
 * s'écarte de toute façon par les mots quand le lecteur ne l'ouvre pas.
 */
export const SOURCES: Famille = {
  catalogue: {
    remux: ['REMUX', 'COMPLETE BLURAY', 'FULL BLURAY', 'FULL ISO', 'ISO', 'BDMV'],
    bluray: ['BluRay', 'Blu-Ray'],
    web: ['WEB-DL', 'WEBDL', 'WEB'],
    bdrip: ['BDRip', 'BRRip'],
    light: ['HDLight', 'UHDLight', '4KLight', 'Light', 'mHD'],
    webrip: ['WEBRip'],
    hdtv: ['HDTV'],
    dvd: ['DVDRip', 'DVD', 'DVDR'],
    cam: ['CAM', 'HDCAM', 'TS', 'TELESYNC', 'TC'],
  },
  max: 15,
  mots: 15,
  motLongueur: 40,
  nomLongueur: 40,
}

/** Ordre de départ, de la meilleure image à la pire. */
export const SOURCES_DEPART = ['remux', 'bluray', 'web', 'bdrip', 'light', 'webrip', 'hdtv', 'dvd', 'cam'] as const

/**
 * Ordre de reconnaissance, du plus précis au plus vague (14/12/2026) : « 2160p BLURAY
 * 4KLight » est un réencodage léger, pas un Blu-ray ; « WEB » seul passe après « WEBRip ».
 * Une source créée par l'utilisateur passe en premier : elle est ajoutée pour un cas
 * précis (« Blu-ray 3D »).
 */
const PRECISION = ['remux', 'light', 'bdrip', 'bluray', 'webrip', 'web', 'hdtv', 'dvd', 'cam']

/** 25 points pour la première source, 3 de moins à chaque rang. */
export function pointsSource(rang: number): number {
  return Math.max(0, 25 - 3 * rang)
}
/** Source absente du nom ou retirée de la liste : ni favorisée ni pénalisée. */
export const POINTS_SOURCE_INCONNUE = 10

export function pointsCodec(rang: number): number {
  return POINTS_CODEC[rang] ?? 0
}

export function codecsDepart(): ElementClasse[] {
  return depuisCatalogue(CODECS_DEPART, CODECS)
}

export function sourcesDepart(): ElementClasse[] {
  return depuisCatalogue(SOURCES_DEPART, SOURCES)
}

export interface Trouve {
  element: ElementClasse
  /** Rang dans la liste de l'utilisateur (0 = le préféré). */
  rang: number
  /** Mot reconnu dans la ligne. */
  mot: string
}

function chercher(n: string, liste: readonly ElementClasse[], i: number): Trouve | null {
  const element = liste[i]
  const mot = element?.mots.find((m) => contientMot(n, m))
  return element && mot ? { element, rang: i, mot } : null
}

/** Codec reconnu dans un texte normalisé : le mieux classé s'il y en a plusieurs. */
export function trouverCodec(n: string, codecs: readonly ElementClasse[]): Trouve | null {
  for (let i = 0; i < codecs.length; i++) {
    const t = chercher(n, codecs, i)
    if (t) return t
  }
  return null
}

/** Source reconnue dans un texte normalisé, de la plus précise à la plus vague. */
export function trouverSource(n: string, sources: readonly ElementClasse[]): Trouve | null {
  const ordre = sources
    .map((e, i) => ({ e, i }))
    .sort((a, b) => precision(a.e) - precision(b.e))
  for (const { i } of ordre) {
    const t = chercher(n, sources, i)
    if (t) return t
  }
  return null
}

function precision(e: ElementClasse): number {
  if (estAutre(e.id)) return -1
  const p = PRECISION.indexOf(e.id)
  return p < 0 ? PRECISION.length : p
}
