// Avis de nouvelle version (14/12/2026). Une extension chargée hors boutique ne se met jamais à
// jour seule : Tamis demande à GitHub le numéro de la dernière version publiée, une fois par jour
// au plus, et n'envoie rien d'autre.

/** Adresse de la dernière version publiée (API publique de GitHub, sans compte). */
export const ADRESSE_DERNIERE = 'https://api.github.com/repos/gagresta/Tamis/releases/latest'
/** Seuls fichiers que Tamis accepte de télécharger : ceux des versions de son propre dépôt. */
const PREFIXE_FICHIER = 'https://github.com/gagresta/Tamis/releases/download/'
const PREFIXE_PAGE = 'https://github.com/gagresta/Tamis/releases/tag/'
/** Une vérification par jour au plus : la fenêtre peut s'ouvrir cent fois par jour. */
export const INTERVALLE_MS = 24 * 60 * 60 * 1000

export type Frequence = 'jour' | 'semaine' | 'mois'
/** Au choix de chacun (14/12/2026) : chaque jour, chaque semaine (départ) ou chaque mois. */
export const INTERVALLES: Readonly<Record<Frequence, number>> = { jour: INTERVALLE_MS, semaine: 7 * INTERVALLE_MS, mois: 30 * INTERVALLE_MS }

export interface Disponible {
  version: string
  zip: string
  page: string
}

const NUMERO = /^(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/

/** -1, 0 ou 1 ; null si l'un des numéros n'est pas de la forme 1.2.3. */
export function comparer(a: string, b: string): -1 | 0 | 1 | null {
  const x = NUMERO.exec(a)
  const y = NUMERO.exec(b)
  if (!x || !y) return null
  for (let i = 1; i <= 3; i++) {
    const d = Number(x[i]) - Number(y[i])
    if (d) return d > 0 ? 1 : -1
  }
  return 0
}

/**
 * Lit la réponse de GitHub. Rien n'est cru sur parole : numéro de la forme v1.2.3, fichier
 * Tamis-1.2.3.zip de ce dépôt uniquement (une réponse détournée ne doit rien faire télécharger).
 */
export function lireReponse(json: unknown): Disponible | null {
  if (!json || typeof json !== 'object') return null
  const r = json as { tag_name?: unknown; html_url?: unknown; draft?: unknown; prerelease?: unknown; assets?: unknown }
  if (r.draft === true || r.prerelease === true || typeof r.tag_name !== 'string') return null
  const tag = /^v(\d{1,4}\.\d{1,4}\.\d{1,4})$/.exec(r.tag_name)
  if (!tag) return null
  const version = tag[1] ?? ''
  const attendu = `${PREFIXE_FICHIER}${r.tag_name}/Tamis-${version}.zip`
  const fichiers = Array.isArray(r.assets) ? r.assets : []
  const zip = fichiers
    .map((f: unknown) => (f && typeof f === 'object' ? (f as { browser_download_url?: unknown }).browser_download_url : null))
    .find((u) => u === attendu)
  if (typeof zip !== 'string') return null
  const page = `${PREFIXE_PAGE}${r.tag_name}`
  return { version, zip, page }
}

/** Faut-il redemander à GitHub ? Une date future (horloge reculée) compte comme ancienne. */
export function doitVerifier(derniere: number | null, maintenant: number, frequence: Frequence = 'jour'): boolean {
  if (derniere === null || !Number.isFinite(derniere)) return true
  const ecart = maintenant - derniere
  return ecart < 0 || ecart >= INTERVALLES[frequence]
}

/** La version publiée, si elle est plus récente que celle installée ; sinon null. */
export function plusRecente(installee: string, publiee: Disponible | null): Disponible | null {
  if (!publiee) return null
  return comparer(publiee.version, installee) === 1 ? publiee : null
}
