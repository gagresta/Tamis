import { nettoyer, type Reglages } from './reglages'

/** Format du fichier : numéro à monter si la structure change un jour sans rester lisible. */
export const FORMAT = 1
/** Un fichier de réglages réel fait quelques Ko ; au-delà, ce n'est pas un fichier Tamis. */
export const TAILLE_MAX_OCTETS = 200_000

export type ErreurImport = 'taille' | 'json' | 'format' | 'version'
export type ResultatImport = { ok: true; reglages: Reglages } | { ok: false; erreur: ErreurImport }

export function nomFichier(date: Date): string {
  return `tamis-reglages-${date.toISOString().slice(0, 10)}.json`
}

export function exporter(r: Reglages, date: Date): string {
  return `${JSON.stringify({ application: 'tamis', format: FORMAT, exporte: date.toISOString(), reglages: nettoyer(r) }, null, 2)}\n`
}

/** Lit un fichier exporté. Tout ce qui y est est revérifié : valeurs invalides écartées, champs inconnus ignorés. */
export function lireImport(texte: string): ResultatImport {
  if (texte.length > TAILLE_MAX_OCTETS) return { ok: false, erreur: 'taille' }
  let donnees: unknown
  try {
    donnees = JSON.parse(texte)
  } catch {
    return { ok: false, erreur: 'json' }
  }
  if (!donnees || typeof donnees !== 'object') return { ok: false, erreur: 'format' }
  const d = donnees as Record<string, unknown>
  if (d.application !== 'tamis' || !d.reglages || typeof d.reglages !== 'object') return { ok: false, erreur: 'format' }
  if (typeof d.format !== 'number' || d.format > FORMAT) return { ok: false, erreur: 'version' }
  return { ok: true, reglages: nettoyer(d.reglages) }
}
