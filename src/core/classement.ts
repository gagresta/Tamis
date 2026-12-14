import { normaliser } from './texte'

/**
 * Liste classée (14/12/2026) : langues, codecs et sources fonctionnent de la même façon.
 * Un catalogue de départ, un ordre modifiable, des mots modifiables pour chaque élément, et
 * « Autre » pour ce que le catalogue ne connaît pas encore : les nouveautés s'ajoutent sans
 * attendre une version de Tamis.
 */
export interface ElementClasse {
  /** Identifiant du catalogue, ou « autre-1 »… pour un élément créé par l'utilisateur. */
  id: string
  /** Nom donné par l'utilisateur, seulement pour un élément « autre ». */
  nom?: string
  mots: string[]
}

export interface Famille {
  /** Mots de départ de chaque élément connu. */
  catalogue: Readonly<Record<string, readonly string[]>>
  /** Éléments au plus (le stockage synchronisé limite chaque réglage à 8 Ko). */
  max: number
  mots: number
  motLongueur: number
  nomLongueur: number
}

const AUTRE = /^autre-[1-9]$/

export function estAutre(id: string): boolean {
  return AUTRE.test(id)
}

function motsPropres(valeur: unknown, f: Famille): string[] {
  if (!Array.isArray(valeur)) return []
  const vus = new Set<string>()
  const sortie: string[] = []
  for (const v of valeur) {
    if (typeof v !== 'string') continue
    const mot = v.trim()
    const cle = normaliser(mot)
    if (!cle || mot.length > f.motLongueur || vus.has(cle)) continue
    vus.add(cle)
    sortie.push(mot)
    if (sortie.length >= f.mots) break
  }
  return sortie
}

/** Liste sûre à partir de n'importe quelle valeur : identifiants connus, sans doublon, plafonnée. */
export function elementsPropres(valeur: unknown, f: Famille): ElementClasse[] {
  if (!Array.isArray(valeur)) return []
  const sortie: ElementClasse[] = []
  for (const v of valeur) {
    if (!v || typeof v !== 'object') continue
    const b = v as Record<string, unknown>
    const id = typeof b.id === 'string' ? b.id : ''
    if (sortie.some((e) => e.id === id)) continue
    const depart = Object.hasOwn(f.catalogue, id) ? f.catalogue[id] : undefined
    if (depart) {
      sortie.push({ id, mots: Array.isArray(b.mots) ? motsPropres(b.mots, f) : [...depart] })
    } else if (AUTRE.test(id)) {
      const nom = typeof b.nom === 'string' ? b.nom.trim().slice(0, f.nomLongueur) : ''
      if (nom) sortie.push({ id, nom, mots: motsPropres(b.mots, f) })
    }
    if (sortie.length >= f.max) break
  }
  return sortie
}

/** Élément du catalogue avec ses mots de départ. */
export function duCatalogue(id: string, f: Famille): ElementClasse | null {
  const mots = Object.hasOwn(f.catalogue, id) ? f.catalogue[id] : undefined
  return mots ? { id, mots: [...mots] } : null
}

/** Éléments du catalogue dans l'ordre donné, avec leurs mots de départ. */
export function depuisCatalogue(ids: readonly string[], f: Famille): ElementClasse[] {
  return ids.map((id) => duCatalogue(id, f)).filter((e) => e !== null)
}

/** Prochain identifiant libre pour un élément « autre ». */
export function idAutreLibre(liste: readonly ElementClasse[]): string | null {
  for (let i = 1; i <= 9; i++) if (!liste.some((e) => e.id === `autre-${i}`)) return `autre-${i}`
  return null
}

/** Tous les mots d'une liste. */
export function motsDe(liste: readonly ElementClasse[]): string[] {
  return liste.flatMap((e) => e.mots)
}
