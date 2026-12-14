import { normaliser } from './texte'

/**
 * Langues d'un fichier (14/12/2026, revu le même jour) : chaque utilisateur classe jusqu'à
 * trois langues, chacune reconnue aux mots du nom de fichier. La liste n'est pas figée :
 * un catalogue de départ, des mots modifiables, et « Autre » pour une langue absente.
 * Fichier à part : la notation et les réglages en dépendent sans dépendre l'un de l'autre.
 */
export interface LangueChoisie {
  /** Identifiant du catalogue, ou « autre-1 »… pour une langue créée par l'utilisateur. */
  id: string
  /** Nom donné par l'utilisateur, seulement pour une langue « autre ». */
  nom?: string
  mots: string[]
}

/**
 * Mots de départ, les plus vus dans les noms de fichiers (modifiables par chacun).
 * MULTi annonce plusieurs pistes sans dire lesquelles : il est rangé dans « Version
 * originale », qui l'accompagne presque toujours ; chacun peut l'ajouter à sa langue.
 * VF2 porte les deux doublages français. VOF (film tourné en français) est rangé avec la VFF,
 * VOA est la version originale en anglais, SUBFRENCH et STFR valent VOSTFR
 * (codifications d'usage des noms de versions, relevées le 14/12/2026).
 */
export const CATALOGUE: Readonly<Record<string, readonly string[]>> = {
  'fr-fr': ['VFF', 'VFI', 'TRUEFRENCH', 'FRENCH', 'VF2', 'VOF'],
  'fr-qc': ['VFQ', 'VF2'],
  'fr-be': ['VFB'],
  vo: ['VO', 'VOST', 'VOSTFR', 'SUBFRENCH', 'STFR', 'VOA', 'MULTi'],
  en: ['ENGLISH', 'ENG', 'VOA'],
  de: ['GERMAN', 'DEUTSCH', 'GER'],
  es: ['SPANISH', 'CASTELLANO', 'ESP'],
  'es-la': ['LATINO', 'LATAM'],
  it: ['ITALIAN', 'ITA'],
  'pt-pt': ['PORTUGUESE', 'PT-PT'],
  'pt-br': ['BRAZILIAN', 'PT-BR', 'DUBLADO'],
  nl: ['DUTCH', 'NL'],
  pl: ['POLISH', 'PL', 'LEKTOR'],
  ru: ['RUSSIAN', 'RUS'],
  tr: ['TURKISH', 'TUR'],
  ar: ['ARABIC', 'ARA'],
  ja: ['JAPANESE', 'JPN'],
  ko: ['KOREAN', 'KOR'],
  zh: ['CHINESE', 'MANDARIN', 'CHI'],
  hi: ['HINDI', 'HIN'],
  sv: ['SWEDISH', 'SWE'],
  da: ['DANISH', 'DAN'],
  no: ['NORWEGIAN', 'NOR'],
  fi: ['FINNISH', 'FIN'],
}
export const IDS_CATALOGUE = Object.keys(CATALOGUE)

/** Points par rang : la première langue pèse plus qu'un mot bonus. */
export const POINTS_RANG = [18, 8, 4] as const
export const LIMITES_LANGUES = { langues: POINTS_RANG.length, mots: 15, motLongueur: 40, nomLongueur: 40 } as const

const AUTRE = /^autre-[1-9]$/

function motsPropres(valeur: unknown): string[] {
  if (!Array.isArray(valeur)) return []
  const vus = new Set<string>()
  const sortie: string[] = []
  for (const v of valeur) {
    if (typeof v !== 'string') continue
    const mot = v.trim()
    const cle = normaliser(mot)
    if (!cle || mot.length > LIMITES_LANGUES.motLongueur || vus.has(cle)) continue
    vus.add(cle)
    sortie.push(mot)
    if (sortie.length >= LIMITES_LANGUES.mots) break
  }
  return sortie
}

/** Liste sûre à partir de n'importe quelle valeur : identifiants connus, sans doublon, trois au plus. */
export function languesPropres(valeur: unknown): LangueChoisie[] {
  if (!Array.isArray(valeur)) return []
  const sortie: LangueChoisie[] = []
  for (const v of valeur) {
    if (!v || typeof v !== 'object') continue
    const b = v as Record<string, unknown>
    const id = typeof b.id === 'string' ? b.id : ''
    if (sortie.some((l) => l.id === id)) continue
    if (Object.hasOwn(CATALOGUE, id)) {
      sortie.push({ id, mots: Array.isArray(b.mots) ? motsPropres(b.mots) : [...CATALOGUE[id]!] })
    } else if (AUTRE.test(id)) {
      const nom = typeof b.nom === 'string' ? b.nom.trim().slice(0, LIMITES_LANGUES.nomLongueur) : ''
      if (nom) sortie.push({ id, nom, mots: motsPropres(b.mots) })
    }
    if (sortie.length >= LIMITES_LANGUES.langues) break
  }
  return sortie
}

/** Réglages d'avant cette version (une préférée, une secondaire parmi trois) : même choix. */
export function depuisAnciennes(preferee: unknown, secondaire: unknown): LangueChoisie[] {
  const ANCIENNES: Record<string, string> = { vff: 'fr-fr', vfq: 'fr-qc', vo: 'vo' }
  const ids = [preferee, secondaire].map((x) => (typeof x === 'string' ? ANCIENNES[x] : undefined)).filter((x) => x !== undefined)
  return languesPropres(ids.map((id) => ({ id })))
}

/** Langue de départ ajoutée depuis le catalogue, avec ses mots courants. */
export function langueDuCatalogue(id: string): LangueChoisie | null {
  const mots = Object.hasOwn(CATALOGUE, id) ? CATALOGUE[id] : undefined
  return mots ? { id, mots: [...mots] } : null
}

/** Prochain identifiant libre pour une langue « autre ». */
export function idAutreLibre(langues: readonly LangueChoisie[]): string | null {
  for (let i = 1; i <= 9; i++) if (!langues.some((l) => l.id === `autre-${i}`)) return `autre-${i}`
  return null
}

/** Tous les mots de langue choisis : ni mots bonus, ni mots repérés. */
export function motsDesLangues(langues: readonly LangueChoisie[]): string[] {
  return langues.flatMap((l) => l.mots)
}
