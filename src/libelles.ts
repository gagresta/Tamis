import type { Analyse, Note, Verdict } from './core/note'
import { formaterGo, t } from './i18n'

/** « Blu-ray · 1080p · x265 · 10,4 Go » */
export function resume(a: Analyse): string {
  const parts: string[] = []
  if (a.source) parts.push(t(`source_${a.source}`))
  if (a.definition) parts.push(`${a.definition}p`)
  if (a.efficace) parts.push(a.av1 ? 'AV1' : 'x265')
  if (a.hdr) parts.push('HDR')
  if (a.tailleGo !== null) parts.push(formaterGo(a.tailleGo))
  return parts.join(' · ') || t('formatInconnu')
}

/** Pourquoi cette ligne est le meilleur choix. */
export function explication(n: Note): string {
  const parts = [t('explication', resume(n.analyse), formaterGo(n.tailleIdealeGo))]
  const langues = n.langues.filter((m) => m !== null)
  if (langues.length) parts.push(t('explicationLangue', [...new Set(langues)].join(', ')))
  if (n.analyse.bonus.length) parts.push(t('explicationBonus', n.analyse.bonus.join(', ')))
  return parts.join(' ')
}

/** Pourquoi cette ligne est écartée. */
export function raisonEcart(v: Verdict): string {
  return t('barreMots', v.mots.join(', '))
}
