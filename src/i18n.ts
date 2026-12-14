/** Texte traduit ; la clé elle-même si elle manque, pour la repérer à l'écran. */
export function t(cle: string, ...valeurs: string[]): string {
  return chrome.i18n.getMessage(cle, valeurs) || cle
}

/** Remplit les éléments marqués data-i18n (texte) et data-i18n-<attribut>. */
export function traduirePage(racine: ParentNode = document): void {
  document.documentElement.lang = chrome.i18n.getUILanguage()
  for (const el of racine.querySelectorAll<HTMLElement>('*')) {
    for (const attr of el.getAttributeNames()) {
      if (!attr.startsWith('data-i18n')) continue
      const cle = el.getAttribute(attr) ?? ''
      if (attr === 'data-i18n') el.textContent = t(cle)
      else el.setAttribute(attr.slice('data-i18n-'.length), t(cle))
    }
  }
}

export function formaterGo(go: number): string {
  return t('tailleGo', new Intl.NumberFormat(chrome.i18n.getUILanguage(), { maximumFractionDigits: go < 10 ? 2 : 1 }).format(go))
}
