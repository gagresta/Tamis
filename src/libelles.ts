import type { Analyse, Note, Verdict } from './core/note'
import { nomElement } from './classement-ui'
import { formaterGo, t } from './i18n'

/** « Blu-ray · 1080p · x265 · 10,4 Go » */
export function resume(a: Analyse): string {
  const parts: string[] = []
  if (a.source) parts.push(nomElement('sources', a.source.element))
  if (a.definition) parts.push(`${a.definition}p`)
  // Le mot tel qu'écrit dans la ligne (« x264 », « HEVC ») : c'est ce que l'utilisateur reconnaît.
  if (a.codec) parts.push(a.codec.mot)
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
