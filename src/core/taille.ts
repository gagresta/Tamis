const MOTIF = '(\\d+(?:[.,]\\d+)?)\\s?(to|tb|tio|tib|go|gb|gio|gib|mo|mb|mio|mib)\\b'

/** Teste la présence d'une taille (« 3.85 Go », « 681 MB »…) dans un texte. */
export const TAILLE_PRESENTE = new RegExp(MOTIF, 'i')

const FACTEUR_GO: Record<string, number> = {
  to: 1024, tb: 1024, tio: 1024, tib: 1024,
  go: 1, gb: 1, gio: 1, gib: 1,
  mo: 1 / 1024, mb: 1 / 1024, mio: 1 / 1024, mib: 1 / 1024,
}

/**
 * Taille en Go lue dans le texte, ou null.
 * La dernière taille l'emporte (14/12/2026) : la colonne taille suit le nom du fichier,
 * qui peut lui-même contenir un nombre suivi d'une unité.
 */
export function lireTailleGo(texte: string): number | null {
  const toutes = [...texte.matchAll(new RegExp(MOTIF, 'gi'))]
  const derniere = toutes.at(-1)
  if (!derniere) return null
  const valeur = Number.parseFloat(derniere[1]!.replace(',', '.'))
  const facteur = FACTEUR_GO[derniere[2]!.toLowerCase()]
  if (!Number.isFinite(valeur) || valeur <= 0 || facteur === undefined) return null
  return valeur * facteur
}
