import type { Ecran, Priorite, Reglages, RegleMot } from './reglages'
import { POINTS_RANG, type LangueChoisie } from './langues'
import { contientMot, normaliser } from './texte'
import { lireTailleGo } from './taille'

export type Definition = 2160 | 1080 | 720 | 480
export type Source =
  | 'disque' | 'remux' | 'light' | 'bdrip' | 'bluray'
  | 'webrip' | 'web' | 'hdtv' | 'dvd' | 'cam'

export interface Analyse {
  definition: Definition | null
  source: Source | null
  /** x265 / HEVC / AV1 : meilleure image à taille égale. */
  efficace: boolean
  hdr: boolean
  /** Pour l'affichage seulement (« AV1 » au lieu de « x265 ») : l'écarter passe par les mots. */
  av1: boolean
  bonus: string[]
  tailleGo: number | null
}

export interface Note {
  analyse: Analyse
  points: number
  /** Points avant la retenue sur la taille : sert à trouver la meilleure image. */
  qualite: number
  tailleIdealeGo: number
  /** Pour chaque langue choisie, dans l'ordre, le mot trouvé dans la ligne (ou null). */
  langues: (string | null)[]
  /** Faux si la taille dépasse le maximum choisi. */
  retenue: boolean
}

// Ordre du plus précis au plus vague (14/12/2026) : « 2160p BLURAY 4KLight » est un
// réencodage léger, pas un Blu-ray complet ; « web » seul doit passer après « webrip ».
export const SOURCES: readonly [Source, readonly string[]][] = [
  ['disque', ['iso', 'bdmv', 'complete bluray', 'full bluray', 'full iso']],
  ['remux', ['remux']],
  ['light', ['hdlight', 'uhdlight', '4klight', 'light', 'mhd']],
  ['bdrip', ['bdrip', 'brrip']],
  ['bluray', ['bluray', 'blu ray']],
  ['webrip', ['webrip']],
  ['web', ['web dl', 'webdl', 'web']],
  ['hdtv', ['hdtv']],
  ['dvd', ['dvdrip', 'dvd', 'dvdr']],
  ['cam', ['cam', 'hdcam', 'ts', 'telesync', 'tc']],
]

export const DEFINITIONS: readonly [Definition, readonly string[]][] = [
  [2160, ['2160p', '2160', '4k', 'uhd', 'uhdlight', '4klight']],
  [1080, ['1080p', '1080i', '1080', 'fhd']],
  [720, ['720p', '720']],
  [480, ['576p', '480p', 'sd', 'dvdrip', 'dvd']],
]

export const EFFICACES = ['x265', 'h265', 'h 265', 'hevc', 'av1']
const HDR = ['hdr', 'hdr10', 'hdr10plus', 'dv', 'dovi', 'dolby vision']

/** Points de la source : du disque complet au film filmé en salle. */
export const POINTS_SOURCE: Record<Source, number> = {
  disque: 25, remux: 25, bluray: 22, web: 18, bdrip: 15,
  light: 14, webrip: 12, hdtv: 8, dvd: 6, cam: 0,
}
const POINTS_SOURCE_INCONNUE = 10

/** Taille conseillée d'un film d'environ deux heures selon l'écran. */
export const TAILLE_CONSEILLEE: Record<Ecran, number> = { 2160: 16, 1080: 6, 720: 2.5 }

/**
 * Effet de la priorité (14/12/2026) : « peu de place » vise plus petit et pénalise
 * fort chaque écart, « meilleure qualité » vise plus gros et tolère les écarts.
 * La pénalité suit le rapport des tailles (log2) : 100 Mo de plus sur 6 Go ne
 * coûtent presque rien, le double coûte autant que la moitié.
 */
export const PRIORITES: Record<Priorite, { facteur: number; poids: number }> = {
  taille: { facteur: 0.6, poids: 30 },
  equilibre: { facteur: 1, poids: 18 },
  qualite: { facteur: 1.6, poids: 8 },
}

const ORDRE_DEFINITIONS: readonly Definition[] = [480, 720, 1080, 2160]
const BONUS_MAX = 3

function premier<T>(n: string, table: readonly [T, readonly string[]][]): T | null {
  for (const [valeur, mots] of table) if (mots.some((m) => contientMot(n, m))) return valeur
  return null
}

export function analyser(texte: string, preferes: readonly string[]): Analyse {
  const n = normaliser(texte)
  return {
    definition: premier(n, DEFINITIONS),
    source: premier(n, SOURCES),
    efficace: EFFICACES.some((m) => contientMot(n, m)),
    av1: contientMot(n, 'av1'),
    hdr: HDR.some((m) => contientMot(n, m)),
    bonus: preferes.filter((m) => contientMot(n, m)),
    tailleGo: lireTailleGo(texte),
  }
}

/** Points de la définition : celle de l'écran vaut le plus ; au-dessus, c'est de la place perdue. */
export function pointsDefinition(definition: Definition | null, ecran: Ecran): number {
  if (definition === null) return 30
  const ecart = ORDRE_DEFINITIONS.indexOf(definition) - ORDRE_DEFINITIONS.indexOf(Number(ecran) as Definition)
  if (ecart === 0) return 60
  if (ecart > 0) return 52
  return [35, 15, 5][-ecart - 1] ?? 5
}

/** Taille conseillée pour un écran et une priorité, arrondie au dixième de Go. */
export function tailleConseillee(ecran: Ecran, priorite: Priorite): number {
  return Math.round(TAILLE_CONSEILLEE[ecran] * PRIORITES[priorite].facteur * 10) / 10
}

function motDeLangue(texteNormalise: string, l: LangueChoisie): string | null {
  return l.mots.find((m) => contientMot(texteNormalise, m)) ?? null
}

export function noter(texte: string, r: Reglages): Note {
  const analyse = analyser(texte, r.preferes)
  const n = normaliser(texte)
  // Chaque langue compte une fois, à son rang ; une ligne peut en porter plusieurs (MULTi VFF).
  const langues = r.langues.map((l) => motDeLangue(n, l))
  const pointsLangues = langues.reduce((somme, mot, rang) => somme + (mot ? (POINTS_RANG[rang] ?? 0) : 0), 0)
  const ideale = r.tailleIdeale
  const { poids } = PRIORITES[r.priorite]
  const qualite =
    pointsDefinition(analyse.definition, r.ecran) +
    (analyse.source ? POINTS_SOURCE[analyse.source] : POINTS_SOURCE_INCONNUE) +
    (analyse.efficace ? 5 : 0) +
    (analyse.hdr && r.ecran === '2160' ? 4 : 0) +
    Math.min(analyse.bonus.length, BONUS_MAX) * 6 +
    pointsLangues
  // Taille inconnue : comptée comme le double de l'idéal, ni favorisée ni écartée.
  const ecart = analyse.tailleGo === null ? 1 : Math.abs(Math.log2(analyse.tailleGo / ideale))
  const points = qualite - poids * ecart
  const retenue = r.tailleMax === null || analyse.tailleGo === null || analyse.tailleGo <= r.tailleMax
  return { analyse, points: Math.round(points * 10) / 10, qualite, tailleIdealeGo: ideale, retenue, langues }
}

function bat(a: Note, b: Note): boolean {
  if (a.points !== b.points) return a.points > b.points
  return (a.analyse.tailleGo ?? Infinity) < (b.analyse.tailleGo ?? Infinity)
}

export interface Verdict {
  /** Mots qui écartent trouvés dans la ligne (règles dont aucune exception n'est présente). */
  mots: string[]
  /** Note pour le meilleur choix ; null si la ligne est écartée. */
  note: Note | null
}

/** Vrai si la règle écarte ce texte normalisé : le mot y est, aucune exception n'y est. */
export function regleEcarte(texteNormalise: string, r: RegleMot): boolean {
  return contientMot(texteNormalise, r.mot) && !r.sauf.some((e) => contientMot(texteNormalise, e))
}

/** Une ligne : écartée (mot qui écarte) ou notée. L'interdit l'emporte sur le bonus. */
export function juger(texte: string, r: Reglages): Verdict {
  const n = normaliser(texte)
  const mots = r.bloques.filter((regle) => regleEcarte(n, regle)).map((regle) => regle.mot)
  return { mots, note: mots.length ? null : noter(texte, r) }
}

function groupe(n: Note | null): number {
  if (n === null) return 2
  return n.retenue ? 0 : 1
}

/**
 * Ordre d'affichage des lignes (indices) : retenues de la meilleure à la moins bonne,
 * puis non retenues (au-dessus de la taille maximum), puis écartées. À égalité, l'ordre
 * du site est gardé.
 */
export function classement(notes: readonly (Note | null)[]): number[] {
  return notes
    .map((_, i) => i)
    .sort((a, b) => {
      const na = notes[a] ?? null
      const nb = notes[b] ?? null
      const g = groupe(na) - groupe(nb)
      if (g !== 0) return g
      if (na && nb) {
        if (bat(na, nb)) return -1
        if (bat(nb, na)) return 1
      }
      return a - b
    })
}

/** Indice de la meilleure note retenue ; à égalité, la plus petite taille. -1 si aucune. */
export function meilleure(notes: readonly (Note | null)[]): number {
  return classement(notes).find((i) => notes[i]?.retenue) ?? -1
}

/** Meilleur choix et ses deux alternatives (indices, -1 si aucune). */
export interface Podium {
  meilleur: number
  /** Plus petit fichier qui garde la définition du meilleur choix (ou celle de l'écran). */
  leger: number
  /** Meilleure image, taille mise à part, dans la limite de la taille maximum. */
  image: number
}

/**
 * 14/12/2026 : un seul gagnant, plus deux alternatives qui disent pourquoi elles sont là,
 * plutôt qu'un « 2 » qui ne diffère du « 1 » que de quelques points. Une alternative
 * n'apparaît que si elle apporte quelque chose : plus légère, ou plus belle, que le gagnant.
 */
export function podium(notes: readonly (Note | null)[], ecran: Ecran): Podium {
  const meilleur = meilleure(notes)
  const gagnant = notes[meilleur]
  if (!gagnant) return { meilleur, leger: -1, image: -1 }
  const autres = notes.map((n, i) => ({ n, i })).filter((x): x is { n: Note; i: number } => x.i !== meilleur && x.n !== null && x.n.retenue)
  // Garder la définition : un fichier léger en 720p n'est pas une vraie alternative en Full HD.
  const seuil = Math.min(Number(ecran), gagnant.analyse.definition ?? Number(ecran))
  const tailleGagnant = gagnant.analyse.tailleGo ?? Infinity
  let leger = -1
  for (const { n, i } of autres) {
    const t = n.analyse.tailleGo
    if (t === null || t >= tailleGagnant || n.analyse.definition === null || n.analyse.definition < seuil) continue
    const actuel = notes[leger]?.analyse.tailleGo ?? Infinity
    if (t < actuel || (t === actuel && bat(n, notes[leger]!))) leger = i
  }
  let image = -1
  for (const { n, i } of autres) {
    if (i === leger || n.qualite <= gagnant.qualite) continue
    const actuel = notes[image]
    if (!actuel || n.qualite > actuel.qualite || (n.qualite === actuel.qualite && (n.analyse.tailleGo ?? Infinity) < (actuel.analyse.tailleGo ?? Infinity))) image = i
  }
  return { meilleur, leger, image }
}

/** Ordre d'affichage : le meilleur choix, ses alternatives, puis le reste du classement. */
export function ordreAffichage(notes: readonly (Note | null)[], p: Podium): number[] {
  const tete = [p.meilleur, p.leger, p.image].filter((i) => i >= 0)
  return [...tete, ...classement(notes).filter((i) => !tete.includes(i))]
}
