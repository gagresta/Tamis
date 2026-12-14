import { duCatalogue, elementsPropres, motsDe, type ElementClasse, type Famille } from './classement'

/**
 * Langues d'un fichier (14/12/2026, revu le même jour) : chaque utilisateur classe jusqu'à
 * trois langues, chacune reconnue aux mots du nom de fichier. La liste n'est pas figée :
 * un catalogue de départ, des mots modifiables, et « Autre » pour une langue absente.
 * Fichier à part : la notation et les réglages en dépendent sans dépendre l'un de l'autre.
 */
export type LangueChoisie = ElementClasse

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
/** Trois langues au plus : une par rang qui donne des points. */
export const LANGUES: Famille = { catalogue: CATALOGUE, max: POINTS_RANG.length, mots: 15, motLongueur: 40, nomLongueur: 40 }

/** Liste sûre à partir de n'importe quelle valeur : identifiants connus, sans doublon, trois au plus. */
export function languesPropres(valeur: unknown): LangueChoisie[] {
  return elementsPropres(valeur, LANGUES)
}

/** Réglages d'avant cette version (une préférée, une secondaire parmi trois) : même choix. */
export function depuisAnciennes(preferee: unknown, secondaire: unknown): LangueChoisie[] {
  const ANCIENNES: Record<string, string> = { vff: 'fr-fr', vfq: 'fr-qc', vo: 'vo' }
  const ids = [preferee, secondaire].map((x) => (typeof x === 'string' ? ANCIENNES[x] : undefined)).filter((x) => x !== undefined)
  return languesPropres(ids.map((id) => ({ id })))
}

/** Langue de départ ajoutée depuis le catalogue, avec ses mots courants. */
export function langueDuCatalogue(id: string): LangueChoisie | null {
  return duCatalogue(id, LANGUES)
}

/** Tous les mots de langue choisis : ni mots bonus, ni mots repérés. */
export const motsDesLangues = motsDe
