import { LIMITES, tientDansStockage, type Reglages, type RegleMot } from './reglages'
import { contientMot, normaliser } from './texte'

export type Liste = 'bloques' | 'preferes'
export type EtatMot = 'nouveau' | 'present' | 'autreListe' | 'partout'

export interface MotPropose {
  mot: string
  etat: EtatMot
}

const BORDURES = /^[\s[\](){}<>"'«»,;:!?|]+|[\s[\](){}<>"'«»,;:!?|]+$/gu

function echapper(c: string): string {
  return c.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&')
}

/**
 * Mots d'une sélection, coupés aux séparateurs choisis.
 * On retire la ponctuation de bordure et les morceaux faits seulement de chiffres
 * (14/12/2026) : « AC3.5.1 » ne doit pas donner « 5 » et « 1 », qui barreraient tout.
 */
export function decouper(texte: string, separateurs: readonly string[]): string[] {
  const seps = separateurs.length ? separateurs : ['.', ' ']
  // L'espace vaut pour tout blanc (tabulation, retour à la ligne d'une sélection).
  const classe = seps.map((s) => (s === ' ' ? '\\s' : echapper(s))).join('')
  const vus = new Set<string>()
  const mots: string[] = []
  for (const brut of texte.split(new RegExp(`[${classe}]+`, 'u'))) {
    const mot = brut.replace(BORDURES, '').replace(/\s+/g, ' ')
    const cle = normaliser(mot)
    if (!cle || /^\d+$/.test(mot) || mot.length > LIMITES.motLongueur || vus.has(cle)) continue
    vus.add(cle)
    mots.push(mot)
  }
  return mots
}

function autre(liste: Liste): Liste {
  return liste === 'bloques' ? 'preferes' : 'bloques'
}

/** Les mots d'une liste, sans leurs exceptions. */
export function motsDe(r: Reglages, liste: Liste): string[] {
  return liste === 'bloques' ? r.bloques.map((x) => x.mot) : [...r.preferes]
}

/** Réglages avec la liste remplacée par ces mots ; un mot qui écarte garde ses exceptions. */
function avecMots(r: Reglages, liste: Liste, mots: readonly string[]): Reglages {
  if (liste === 'preferes') return { ...r, preferes: [...mots] }
  const avant = new Map(r.bloques.map((x) => [normaliser(x.mot), x.sauf]))
  return { ...r, bloques: mots.map((mot): RegleMot => ({ mot, sauf: [...(avant.get(normaliser(mot)) ?? [])] })) }
}

/**
 * État de chaque mot avant l'ajout. « partout » ne vaut que pour les mots à barrer :
 * un mot présent sur toutes les lignes les barrerait toutes.
 */
export function classer(mots: readonly string[], r: Reglages, liste: Liste, lignes: readonly string[]): MotPropose[] {
  const cles = (l: Liste) => new Set(motsDe(r, l).map(normaliser))
  const dans = cles(liste)
  const ailleurs = cles(autre(liste))
  const textes = lignes.map(normaliser)
  return mots.map((mot) => {
    const cle = normaliser(mot)
    let etat: EtatMot = 'nouveau'
    if (dans.has(cle)) etat = 'present'
    else if (liste === 'bloques' && textes.length > 1 && textes.every((t) => contientMot(t, mot))) etat = 'partout'
    else if (ailleurs.has(cle)) etat = 'autreListe'
    return { mot, etat }
  })
}

/** Réglages après l'ajout : sans doublon, retirés de l'autre liste, dans la limite permise. */
export function ajouterMots(r: Reglages, liste: Liste, mots: readonly string[]): { reglages: Reglages; ajoutes: string[] } {
  const actuels = motsDe(r, liste)
  const cles = new Set(actuels.map(normaliser))
  const ajoutes: string[] = []
  for (const mot of mots) {
    const cle = normaliser(mot)
    if (!cle || mot.length > LIMITES.motLongueur || cles.has(cle)) continue
    if (actuels.length + ajoutes.length >= LIMITES.mots) break
    cles.add(cle)
    ajoutes.push(mot)
  }
  const retires = new Set(ajoutes.map(normaliser))
  const o = autre(liste)
  const ajoute = avecMots(r, liste, [...actuels, ...ajoutes])
  const reglages = avecMots(ajoute, o, motsDe(r, o).filter((m) => !retires.has(normaliser(m))))
  if (!tientDansStockage(reglages)) return { reglages: r, ajoutes: [] }
  return { reglages, ajoutes }
}

/** Retire un mot d'une liste (comparaison sans casse ni accents). */
export function retirerMot(r: Reglages, liste: Liste, mot: string): Reglages {
  const cle = normaliser(mot)
  return avecMots(r, liste, motsDe(r, liste).filter((m) => normaliser(m) !== cle))
}

/**
 * Remplace les exceptions d'un mot qui écarte : découpées comme une sélection, sans
 * doublon ni le mot lui-même, dans la limite permise.
 */
export function changerExceptions(r: Reglages, mot: string, sauf: readonly string[]): Reglages {
  const cle = normaliser(mot)
  const vus = new Set<string>([cle])
  const propres: string[] = []
  for (const e of sauf) {
    const c = normaliser(e)
    if (!c || e.length > LIMITES.motLongueur || vus.has(c)) continue
    vus.add(c)
    propres.push(e.trim())
    if (propres.length >= LIMITES.exceptions) break
  }
  return { ...r, bloques: r.bloques.map((x) => (normaliser(x.mot) === cle ? { mot: x.mot, sauf: propres } : x)) }
}
