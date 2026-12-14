import { TAILLE_PRESENTE } from './taille'

/** Classe des éléments ajoutés par Tamis, à ignorer partout. */
export const CLASSE_AJOUT = 'tamis-badge'

const PROFONDEUR_MAX = 12
/** Plafond de textes examinés : une page géante ne doit pas figer l'onglet. */
const TEXTES_MAX = 5000
const TAILLES = new RegExp(TAILLE_PRESENTE.source, 'gi')

/**
 * Texte d'une ligne, morceaux séparés par un espace, sans ce que Tamis y a ajouté.
 * textContent colle les morceaux (14/12/2026) : « 3.85 Go » suivi du bouton
 * « Révéler » donnait « 3.85 GoRévéler », où ni la taille ni un mot entier ne se lisaient.
 */
export function texteLigne(el: Element): string {
  const marcheur = el.ownerDocument.createTreeWalker(el, 4 /* NodeFilter.SHOW_TEXT */)
  const morceaux: string[] = []
  for (let n = marcheur.nextNode(); n; n = marcheur.nextNode()) {
    const v = n.nodeValue?.trim()
    if (v && !n.parentElement?.closest(`.${CLASSE_AJOUT}, script, style, noscript, template`)) morceaux.push(v)
  }
  return morceaux.join(' ')
}

/** Nombre de tailles affichées, gardé le temps d'un passage : chaque ligne est lue une fois. */
function compteur(): (el: Element) => number {
  const memo = new Map<Element, number>()
  return (el) => {
    let n = memo.get(el)
    if (n === undefined) {
      n = texteLigne(el).match(TAILLES)?.length ?? 0
      memo.set(el, n)
    }
    return n
  }
}

/**
 * Lignes d'une liste de fichiers : éléments répétés côte à côte qui affichent chacun
 * une seule taille. Méthode (14/12/2026) : on part de chaque taille trouvée et on
 * remonte jusqu'au premier ancêtre dont un frère de même balise affiche aussi une
 * seule taille. Ça vaut pour un tableau comme pour une grille de <div>, sans rien
 * connaître du site. Un frère qui affiche plusieurs tailles est un autre bloc de
 * lignes, pas une ligne : on ne s'arrête pas sur lui.
 */
export function trouverLignes(racine: Element): Element[] {
  const marcheur = racine.ownerDocument.createTreeWalker(racine, 4 /* NodeFilter.SHOW_TEXT */)
  const lignes = new Set<Element>()
  const nbTailles = compteur()
  let vus = 0
  for (let n = marcheur.nextNode(); n && vus < TEXTES_MAX; n = marcheur.nextNode(), vus++) {
    const parent = n.parentElement
    if (!parent || !TAILLE_PRESENTE.test(n.nodeValue ?? '')) continue
    if (parent.closest(`.${CLASSE_AJOUT}, script, style, noscript, template`)) continue
    const ligne = remonter(parent, racine, nbTailles)
    if (ligne) lignes.add(ligne)
  }
  return [...lignes]
}

function remonter(depart: Element, racine: Element, nbTailles: (el: Element) => number): Element | null {
  let el: Element | null = depart
  for (let i = 0; el && el !== racine && i < PROFONDEUR_MAX; i++) {
    const parent: Element | null = el.parentElement
    if (!parent) return null
    if (nbTailles(el) > 1) return null
    const balise = el.tagName
    for (const f of parent.children) {
      if (f !== el && f.tagName === balise && nbTailles(f) === 1) return el
    }
    el = parent
  }
  return null
}
