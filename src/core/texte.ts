/** Texte comparable : sans accents ni casse, ponctuation réduite à des espaces. */
export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/**
 * Vrai si le mot (ou groupe de mots) apparaît entier dans un texte déjà normalisé.
 * Mot entier (14/12/2026) : « TS » ne doit pas barrer « TSA » ni « CAM » « CAMERA ».
 */
export function contientMot(texteNormalise: string, mot: string): boolean {
  const m = normaliser(mot)
  if (!m) return false
  return ` ${texteNormalise} `.includes(` ${m} `)
}

/** Mots de la liste présents dans le texte, dans l'ordre de la liste. */
export function motsTrouves(texte: string, mots: readonly string[]): string[] {
  const n = normaliser(texte)
  return mots.filter((m) => contientMot(n, m))
}
