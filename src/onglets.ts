/**
 * Onglets accessibles (motif ARIA « tabs ») : flèches, Début et Fin au clavier, un seul
 * onglet dans l'ordre de tabulation. L'onglet ouvert suit l'adresse (#reglages, #assistant,
 * #aide) pour qu'un lien ouvre directement le bon.
 */
export function brancherOnglets(surOuverture?: (nom: string) => void): void {
  const onglets = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
  const nomDe = (o: HTMLButtonElement) => o.id.replace('onglet-', '')

  function ouvrir(onglet: HTMLButtonElement, focus: boolean): void {
    for (const o of onglets) {
      const actif = o === onglet
      o.setAttribute('aria-selected', String(actif))
      o.tabIndex = actif ? 0 : -1
      document.getElementById(o.getAttribute('aria-controls') ?? '')!.hidden = !actif
    }
    if (focus) onglet.focus()
    history.replaceState(null, '', `#${nomDe(onglet)}`)
    surOuverture?.(nomDe(onglet))
  }

  for (const o of onglets) {
    o.addEventListener('click', () => ouvrir(o, false))
    o.addEventListener('keydown', (e) => {
      const i = onglets.indexOf(o)
      const cible = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: onglets.length - 1 }[e.key]
      if (cible === undefined) return
      e.preventDefault()
      ouvrir(onglets[(cible + onglets.length) % onglets.length]!, true)
    })
  }
  const depuisAdresse = () => {
    const voulu = onglets.find((o) => `#${nomDe(o)}` === location.hash)
    if (voulu) ouvrir(voulu, false)
  }
  window.addEventListener('hashchange', depuisAdresse)
  depuisAdresse()
}
