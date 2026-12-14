import { elementsPropres, motsDe, type ElementClasse } from './classement'
import { CODECS, codecsDepart, SOURCES, sourcesDepart } from './formats'
import { depuisAnciennes, languesPropres, motsDesLangues, type LangueChoisie } from './langues'
import { tailleConseillee } from './note'
import type { Frequence } from './version'
import { normaliser } from './texte'

export type Effet = 'marquer' | 'cacher'
export type Ecran = '2160' | '1080' | '720'
export type Priorite = 'taille' | 'equilibre' | 'qualite'

/**
 * Mot qui écarte une ligne, sauf si elle contient l'une des exceptions.
 * Exemple (14/12/2026) : HDR sauf 2160p, 4K, UHD = « HDR sans 4K », que le lecteur ne lit pas.
 */
export interface RegleMot {
  mot: string
  sauf: string[]
}

export interface Reglages {
  pause: boolean
  effet: Effet
  /** Classer les lignes du meilleur au moins bon (ordre d'affichage seulement). */
  trier: boolean
  /** Prévenir quand une nouvelle version est publiée (14/12/2026). */
  avisVersion: boolean
  /** Rythme de la vérification auprès de GitHub (14/12/2026). */
  frequenceVersion: Frequence
  /** Domaines où Tamis agit (sous-domaines compris), sans « www. ». */
  sites: string[]
  /** Mots qui écartent (ou cachent) une ligne, avec leurs exceptions. */
  bloques: RegleMot[]
  /** Mots qui donnent un bonus dans le choix du meilleur. */
  preferes: string[]
  /** Caractères qui découpent une sélection en mots (clic droit). */
  separateurs: string[]
  ecran: Ecran
  priorite: Priorite
  /** Go ; null = valeur conseillée pour l'écran. */
  /** Toujours renseignée (14/12/2026) : un champ vide laissait deviner la valeur retenue. */
  tailleIdeale: number
  /** Go ; null = pas de limite. */
  tailleMax: number | null
  /** Langues classées, de la préférée à la moins voulue (trois au plus). */
  langues: LangueChoisie[]
  /** Mots repérés sur les pages que l'on ne veut plus voir proposés (14/12/2026). */
  ignores: string[]
  /** Codecs vidéo classés, du préféré au moins voulu (14/12/2026). */
  codecs: ElementClasse[]
  /** Sources classées, de la meilleure image à la pire (14/12/2026). */
  sources: ElementClasse[]
  /** Favoriser le HDR avec un écran 4K (14/12/2026) : certains écrans le rendent mal. */
  hdr4k: boolean
}

/**
 * Plafonds (14/12/2026) : chrome.storage.sync refuse une clé de plus de 8 Ko,
 * chaque liste est rangée sous sa propre clé et doit tenir dessous.
 */
export const LIMITES = {
  mots: 100,
  motLongueur: 40,
  sites: 60,
  siteLongueur: 100,
  separateurs: 10,
  exceptions: 10,
  tailleGo: 2000,
} as const

export const DEFAUTS: Readonly<Reglages> = Object.freeze({
  pause: false,
  effet: 'marquer',
  trier: true,
  avisVersion: true,
  frequenceVersion: 'semaine',
  sites: [],
  bloques: ['CAM', 'HDCAM', 'TS', 'TELESYNC', 'TC'].map((mot) => ({ mot, sauf: [] })),
  preferes: [],
  separateurs: ['.', ' '],
  ecran: '1080',
  priorite: 'equilibre',
  tailleIdeale: tailleConseillee('1080', 'equilibre'),
  tailleMax: null,
  langues: [],
  ignores: [],
  codecs: codecsDepart(),
  sources: sourcesDepart(),
  hdr4k: true,
})

export const CLES = Object.keys(DEFAUTS) as (keyof Reglages)[]

/** Plafond d'une clé de chrome.storage.sync (8 192 octets, nom compris), avec une marge. */
export const OCTETS_PAR_CLE = 8000

/**
 * Vrai si chaque réglage tient dans sa clé du stockage synchronisé (14/12/2026) : avec
 * les exceptions, la liste des mots qui écartent peut dépasser 8 Ko, et le navigateur
 * refuserait alors tout l'enregistrement.
 */
export function tientDansStockage(r: Reglages): boolean {
  const octets = new TextEncoder()
  return CLES.every((cle) => octets.encode(cle + JSON.stringify(r[cle])).length <= OCTETS_PAR_CLE)
}
/** Clés des versions 0.1 à 0.3, converties à la lecture puis effacées du stockage. */
export const CLES_OBSOLETES = ['illisibles', 'languePreferee', 'langueSecondaire'] as const

const NOM_DOMAINE = /^(?=.{1,100}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/
const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/

/** Domaine propre tiré d'une saisie (adresse complète acceptée), ou null s'il est invalide. */
export function normaliserDomaine(saisie: string): string | null {
  const brut = saisie.trim().toLowerCase()
  if (!brut || brut.length > 2048) return null
  let hote: string
  try {
    hote = new URL(brut.includes('://') ? brut : `http://${brut}`).hostname
  } catch {
    return null
  }
  hote = hote.replace(/^www\./, '').replace(/\.$/, '')
  return NOM_DOMAINE.test(hote) || IPV4.test(hote) ? hote : null
}

/** Vrai si l'hôte est un site enregistré ou l'un de ses sous-domaines. */
export function siteActif(hote: string, sites: readonly string[]): boolean {
  const h = hote.toLowerCase().replace(/\.$/, '')
  return sites.some((s) => h === s || h.endsWith(`.${s}`))
}

/** Motifs d'adresses Chrome couvrant les sites (le site et ses sous-domaines). */
export function motifsSites(sites: readonly string[]): string[] {
  return sites.flatMap((s) => (IPV4.test(s) ? [`*://${s}/*`] : [`*://${s}/*`, `*://*.${s}/*`]))
}

function motPropre(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const mot = v.trim().replace(/\s+/g, ' ')
  return normaliser(mot) && mot.length <= LIMITES.motLongueur ? mot : null
}

function listeMots(valeur: unknown, defaut: readonly string[], plafond: number = LIMITES.mots): string[] {
  if (!Array.isArray(valeur)) return [...defaut]
  const vus = new Set<string>()
  const sortie: string[] = []
  for (const v of valeur) {
    const mot = motPropre(v)
    if (!mot || vus.has(normaliser(mot))) continue
    vus.add(normaliser(mot))
    sortie.push(mot)
    if (sortie.length >= plafond) break
  }
  return sortie
}

/** Règles des mots qui écartent ; un simple texte (versions 0.1 à 0.3) devient une règle sans exception. */
function listeRegles(valeur: unknown, defaut: readonly RegleMot[]): RegleMot[] {
  if (!Array.isArray(valeur)) return defaut.map((r) => ({ mot: r.mot, sauf: [...r.sauf] }))
  const vus = new Set<string>()
  const sortie: RegleMot[] = []
  for (const v of valeur) {
    const brut = v && typeof v === 'object' ? (v as Record<string, unknown>) : { mot: v, sauf: [] }
    const mot = motPropre(brut.mot)
    if (!mot || vus.has(normaliser(mot))) continue
    vus.add(normaliser(mot))
    // Le mot lui-même est retiré avant le plafond, sinon il prendrait une place.
    const bruts = Array.isArray(brut.sauf) ? brut.sauf.filter((e) => typeof e !== 'string' || normaliser(e) !== normaliser(mot)) : []
    const sauf = listeMots(bruts, [], LIMITES.exceptions)
    sortie.push({ mot, sauf })
    if (sortie.length >= LIMITES.mots) break
  }
  return sortie
}

/** Mots qui signalent la 4K : exceptions des mots HDR quand l'écran n'est pas 4K. */
export const QUATRE_K: readonly string[] = ['2160p', '2160', '4K', 'UHD', 'UHDLight', '4KLight']

/**
 * Conversion des « formats illisibles » des versions 0.1 à 0.3 (cases en dur) en mots
 * (14/12/2026) : tout passe par les mots, qui évoluent avec le temps.
 */
export function reglesIllisibles(valeur: unknown): RegleMot[] {
  if (!Array.isArray(valeur)) return []
  const regles: RegleMot[] = []
  if (valeur.includes('hdrSans4k')) {
    for (const mot of ['HDR', 'HDR10', 'HDR10Plus', 'DV', 'DoVi', 'Dolby Vision']) regles.push({ mot, sauf: [...QUATRE_K] })
  }
  if (valeur.includes('av1')) regles.push({ mot: 'AV1', sauf: [] })
  if (valeur.includes('disque')) for (const mot of ['ISO', 'BDMV', 'COMPLETE BLURAY', 'FULL BLURAY']) regles.push({ mot, sauf: [] })
  return regles
}

function listeSites(valeur: unknown): string[] {
  if (!Array.isArray(valeur)) return []
  const sortie = new Set<string>()
  for (const v of valeur) {
    if (typeof v !== 'string') continue
    const d = normaliserDomaine(v)
    if (d) sortie.add(d)
    if (sortie.size >= LIMITES.sites) break
  }
  return [...sortie]
}

function separateurValide(v: unknown): v is string {
  if (typeof v !== 'string' || [...v].length !== 1) return false
  if (/[\p{L}\p{N}]/u.test(v)) return false
  return v === ' ' || v.trim() !== ''
}

/** Un séparateur est un seul caractère visible ou l'espace ; jamais de liste vide. */
function listeSeparateurs(valeur: unknown): string[] {
  if (!Array.isArray(valeur)) return [...DEFAUTS.separateurs]
  const sortie = new Set<string>()
  for (const v of valeur) {
    if (separateurValide(v)) sortie.add(v)
    if (sortie.size >= LIMITES.separateurs) break
  }
  return sortie.size ? [...sortie] : [...DEFAUTS.separateurs]
}

function tailleOuNull(valeur: unknown): number | null {
  if (typeof valeur !== 'number' || !Number.isFinite(valeur)) return null
  return valeur > 0 && valeur <= LIMITES.tailleGo ? valeur : null
}

/** Lit une taille saisie (« 6 », « 6,5 », vide). undefined = saisie invalide. */
export function lireSaisieTaille(saisie: string): number | null | undefined {
  const s = saisie.trim().replace(',', '.')
  if (!s) return null
  if (!/^\d+(?:\.\d+)?$/.test(s)) return undefined
  const n = Number.parseFloat(s)
  return n > 0 && n <= LIMITES.tailleGo ? n : undefined
}

/** Réglages sûrs à partir de n'importe quelle valeur stockée (ancienne version, valeur abîmée…). */
export function nettoyer(brut: unknown): Reglages {
  const b = (brut && typeof brut === 'object' ? brut : {}) as Record<string, unknown>
  const anciens = reglesIllisibles(b.illisibles)
  const brutsBloques = anciens.length ? [...(Array.isArray(b.bloques) ? b.bloques : DEFAUTS.bloques), ...anciens] : b.bloques
  const bloques = listeRegles(brutsBloques, DEFAUTS.bloques)
  const ecran: Ecran = b.ecran === '2160' || b.ecran === '720' ? b.ecran : '1080'
  const priorite: Priorite = b.priorite === 'taille' || b.priorite === 'qualite' ? b.priorite : 'equilibre'
  // Réglages d'avant le 14/12/2026 (préférée et secondaire parmi trois langues) : repris tels quels.
  const langues = Array.isArray(b.langues) ? languesPropres(b.langues) : depuisAnciennes(b.languePreferee, b.langueSecondaire)
  // Réglages d'avant le 14/12/2026 : l'ordre que Tamis suivait alors (x265 favorisé).
  const codecs = Array.isArray(b.codecs) ? elementsPropres(b.codecs, CODECS) : codecsDepart()
  const sources = Array.isArray(b.sources) ? elementsPropres(b.sources, SOURCES) : sourcesDepart()
  const motsLangue = new Set([...motsDesLangues(langues), ...motsDe(codecs), ...motsDe(sources)].map(normaliser))
  const interdits = new Set(bloques.map((r) => normaliser(r.mot)))
  return {
    pause: b.pause === true,
    // « barrer » (versions 0.1 et 0.2) devient « marquer » : le trait gênait la lecture.
    effet: b.effet === 'cacher' ? 'cacher' : 'marquer',
    trier: b.trier !== false,
    avisVersion: b.avisVersion !== false,
    frequenceVersion: b.frequenceVersion === 'jour' || b.frequenceVersion === 'mois' ? b.frequenceVersion : 'semaine',
    sites: listeSites(b.sites),
    bloques,
    // Un mot n'est que dans une liste (14/12/2026) : en cas de doute, l'interdit gagne.
    // Un mot de langue, de codec ou de source n'est pas aussi un mot bonus : il compterait deux fois.
    preferes: listeMots(b.preferes, DEFAUTS.preferes).filter((m) => !interdits.has(normaliser(m)) && !motsLangue.has(normaliser(m))),
    separateurs: listeSeparateurs(b.separateurs),
    ecran,
    priorite,
    // Ancien réglage vide : la taille conseillée qu'il valait.
    tailleIdeale: tailleOuNull(b.tailleIdeale) ?? tailleConseillee(ecran, priorite),
    tailleMax: tailleOuNull(b.tailleMax),
    langues,
    ignores: listeMots(b.ignores, DEFAUTS.ignores),
    codecs,
    sources,
    hdr4k: b.hdr4k !== false,
  }
}
