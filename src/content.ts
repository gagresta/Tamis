import { CLASSE_AJOUT, texteLigne, trouverLignes } from './core/lignes'
import { icone, type NomIcone } from './icones'
import { juger, ordreAffichage, podium, type Verdict } from './core/note'
import { motsReperes, type MotRepere } from './core/reperes'
import { siteActif, type Reglages } from './core/reglages'
import type { Liste } from './core/mots'
import { ouvrirConfirmation } from './confirmation'
import { formaterGo, t } from './i18n'
import { explication, raisonEcart, resume } from './libelles'
import { lireReglages, surChangement } from './stockage'

export interface EtatPage {
  lignes: number
  ecartees: number
  meilleur: string | null
  /** Alternatives au meilleur choix (14/12/2026), résumées ; null si aucune. */
  leger: string | null
  image: string | null
  /** Mots des lignes pas encore réglés, proposés dans la fenêtre. */
  reperes: MotRepere[]
}


export type Role = 'meilleur' | 'leger' | 'image'
export type MessagePage = { type: 'tamis:etat' } | { type: 'tamis:choisir'; liste: Liste; texte: string } | { type: 'tamis:montrer'; role: Role }

const CLASSES = { ecarte: 'tamis-ecarte', cache: 'tamis-cache', meilleur: 'tamis-meilleur', leger: 'tamis-leger', image: 'tamis-image', relatif: 'tamis-relatif', trie: 'tamis-trie' } as const
const DELAI_MS = 300
const SELECTION_MAX = 2000

declare global {
  interface Window {
    tamisCharge?: boolean
  }
}

let reglages: Reglages | null = null
const VIDE: EtatPage = { lignes: 0, ecartees: 0, meilleur: null, leger: null, image: null, reperes: [] }
let etat: EtatPage = VIDE
/** Lignes du meilleur choix et des alternatives, pour les montrer depuis la fenêtre. */
let choisies: Partial<Record<Role, Element>> = {}
let minuterie: ReturnType<typeof setTimeout> | undefined
const observateur = new MutationObserver(() => planifier())

/**
 * Au plus une analyse toutes les 300 ms (14/12/2026) : l'ancien délai repoussé à chaque
 * changement ne laissait jamais passer l'analyse sur une page qui bouge sans cesse
 * (horloge, publicité), mesuré sur le banc.
 */
function planifier(): void {
  if (minuterie !== undefined) return
  minuterie = setTimeout(() => {
    minuterie = undefined
    appliquer()
  }, DELAI_MS)
}

const SURVEILLANCE: MutationObserverInit = { childList: true, subtree: true, characterData: true }
function surveiller(): void {
  observateur.observe(document.body ?? document.documentElement, SURVEILLANCE)
}

/** Empreinte du dernier passage : textes des lignes et nœuds posés par Tamis. */
let empreinte: string | null = null
let poses: Element[] = []
/** Textes des lignes du dernier passage : les mots repérés ne se calculent qu'à la demande. */
let derniersTextes: string[] = []

/** Les ajouts vont dans une cellule pour un <tr> : une ligne de tableau n'accepte que des cellules. */
function hote(ligne: Element, premiere: boolean): HTMLElement {
  if (ligne.tagName !== 'TR') return ligne as HTMLElement
  const cellule = premiere ? ligne.firstElementChild : ligne.lastElementChild
  return (cellule ?? ligne) as HTMLElement
}

function ajout(texte: string, classe: string): HTMLSpanElement {
  const s = document.createElement('span')
  s.className = `${CLASSE_AJOUT} ${classe}`
  s.textContent = texte
  // Texte entier au survol : l'étiquette de raison peut être abrégée.
  if (classe.includes('tamis-raison')) s.title = texte
  return s
}

function poserTitre(ligne: Element, titre: string): void {
  if (ligne.hasAttribute('title')) return
  ligne.setAttribute('title', titre)
  ligne.setAttribute('data-tamis-titre', '')
}

function effacer(): void {
  const toutes = Object.values(CLASSES)
  document.querySelectorAll(toutes.map((c) => `.${c}`).join(',')).forEach((el) => el.classList.remove(...toutes))
  document.querySelectorAll('[data-tamis-titre]').forEach((el) => {
    el.removeAttribute('title')
    el.removeAttribute('data-tamis-titre')
  })
  document.querySelectorAll(`.${CLASSE_AJOUT}`).forEach((el) => el.remove())
  document.querySelectorAll<HTMLElement>('[data-tamis-ordre]').forEach((el) => {
    const avant = el.dataset.tamisOrdre
    if (avant) el.style.order = avant
    else el.style.removeProperty('order')
    delete el.dataset.tamisOrdre
  })
}

function positionner(h: HTMLElement): void {
  if (getComputedStyle(h).position === 'static') h.classList.add(CLASSES.relatif)
}

function ecarter(ligne: Element, v: Verdict, r: Reglages): void {
  const raison = raisonEcart(v)
  poserTitre(ligne, raison)
  if (r.effet === 'cacher') {
    ligne.classList.add(CLASSES.cache)
    return
  }
  ligne.classList.add(CLASSES.ecarte)
  const h = hote(ligne, false)
  positionner(h)
  h.append(ajout(raison, 'tamis-raison'))
}

/**
 * Classe les lignes par la propriété CSS order (14/12/2026) : déplacer les éléments
 * casserait les sites construits avec un cadriciel (React, Vue…), qui gardent la main
 * sur leur contenu. Limite : l'ordre au clavier reste celui du site, et un tableau
 * (<tr>) n'est pas classé, order n'y a aucun effet.
 */
function trier(lignes: Element[], ordre: number[]): void {
  const rang = new Map<Element, number>()
  ordre.forEach((indice, position) => rang.set(lignes[indice]!, position + 1))
  const parents = new Set(lignes.map((l) => l.parentElement).filter((p): p is HTMLElement => p !== null))
  for (const parent of parents) {
    if (getComputedStyle(parent).display.startsWith('table')) continue
    if (!/flex|grid/.test(getComputedStyle(parent).display)) parent.classList.add(CLASSES.trie)
    const enfants = [...parent.children] as HTMLElement[]
    const premiere = enfants.findIndex((e) => rang.has(e))
    enfants.forEach((e, i) => {
      // Ce qui précède la première ligne (en-tête) reste en tête, le reste passe après.
      const valeur = rang.get(e) ?? (i < premiere ? 0 : lignes.length + 1)
      e.dataset.tamisOrdre = e.style.order
      e.style.setProperty('order', String(valeur), 'important')
    })
  }
}

const ROLES: Record<Role, { cle: string; icone: NomIcone; classe: string }> = {
  meilleur: { cle: 'meilleurChoix', icone: 'etoile', classe: 'tamis-pastille' },
  leger: { cle: 'plusLeger', icone: 'leger', classe: 'tamis-pastille tamis-alt-leger' },
  image: { cle: 'meilleureImage', icone: 'image', classe: 'tamis-pastille tamis-alt-image' },
}

/** Pastille et cadre : vert épais pour le meilleur choix, fin et de sa couleur pour une alternative. */
function marquer(ligne: Element, v: Verdict, role: Role): void {
  if (!v.note) return
  ligne.classList.add(CLASSES[role])
  const h = hote(ligne, true)
  positionner(h)
  const { cle, icone: nom, classe } = ROLES[role]
  const badge = ajout(t(cle), classe)
  badge.prepend(icone(nom, 11))
  const detail = explication(v.note)
  badge.title = detail
  badge.append(ajout(` ${detail}`, 'tamis-lecteur'))
  h.prepend(badge)
}

function actif(r: Reglages | null): r is Reglages {
  return Boolean(r && !r.pause && siteActif(location.hostname, r.sites) && document.body)
}

function appliquer(): void {
  observateur.disconnect()
  const r = reglages
  // Site retiré ou pause : tout s'efface et la page n'est plus surveillée (14/12/2026),
  // un onglet resté ouvert ne doit plus rien coûter.
  if (!actif(r)) {
    clearTimeout(minuterie)
    minuterie = undefined
    effacer()
    etat = VIDE
    choisies = {}
    empreinte = null
    poses = []
    derniersTextes = []
    return
  }
  try {
    const lignes = trouverLignes(document.body)
    const textes = lignes.map(texteLigne)
    // Rien n'a changé dans les lignes et les marques sont en place : on ne redessine pas.
    const cle = textes.join('\u0001')
    if (cle === empreinte && poses.every((e) => e.isConnected)) return
    effacer()
    etat = VIDE
    choisies = {}
    derniersTextes = textes
    const verdicts = textes.map((texte) => juger(texte, r))
    let ecartees = 0
    verdicts.forEach((v, i) => {
      if (v.note) return
      ecartees++
      ecarter(lignes[i]!, v, r)
    })
    const notes = verdicts.map((v) => v.note)
    // Trop lourdes : ni écartées ni choisies ; une étiquette neutre dit pourquoi.
    notes.forEach((n, k) => {
      if (!n || n.retenue || r.tailleMax === null) return
      const h = hote(lignes[k]!, false)
      positionner(h)
      h.append(ajout(t('tropLourd', formaterGo(r.tailleMax)), 'tamis-raison tamis-lourd'))
    })
    const p = podium(notes, r.ecran)
    for (const role of ['meilleur', 'leger', 'image'] as const) {
      if (p[role] < 0) continue
      marquer(lignes[p[role]]!, verdicts[p[role]]!, role)
      choisies[role] = lignes[p[role]]!
    }
    if (r.trier) trier(lignes, ordreAffichage(notes, p))
    const resumer = (i: number) => {
      const n = notes[i]
      return n ? resume(n.analyse) : null
    }
    etat = { lignes: lignes.length, ecartees, meilleur: resumer(p.meilleur), leger: resumer(p.leger), image: resumer(p.image), reperes: [] }
    empreinte = cle
    poses = [...document.querySelectorAll(`.${CLASSE_AJOUT}`), ...lignes.filter((l) => l.matches('[class*="tamis-"]'))]
  } finally {
    // Les changements de Tamis ont lieu observateur coupé : ils ne relancent pas d'analyse.
    surveiller()
  }
}

/**
 * Amène la ligne au centre de l'écran (14/12/2026, clic dans la fenêtre) et la fait
 * clignoter un instant pour la repérer ; sans animation si le système le demande.
 */
function montrer(role: Role): void {
  const ligne = choisies[role]
  if (!ligne?.isConnected) return
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches
  ligne.scrollIntoView({ block: 'center', behavior: calme ? 'auto' : 'smooth' })
  observateur.disconnect()
  ligne.classList.remove('tamis-repere')
  void (ligne as HTMLElement).offsetWidth
  ligne.classList.add('tamis-repere')
  setTimeout(() => ligne.classList.remove('tamis-repere'), 1600)
  surveiller()
}

async function recharger(): Promise<void> {
  reglages = await lireReglages()
  // Réglages changés : tout se recalcule, même si les lignes sont les mêmes.
  empreinte = null
  appliquer()
}

function textesLignes(): string[] {
  return document.body ? trouverLignes(document.body).map(texteLigne) : []
}

function demarrer(): void {
  surChangement(() => void recharger())
  chrome.runtime.onMessage.addListener((m: MessagePage, _expediteur, repondre) => {
    if (m?.type === 'tamis:etat') {
      repondre(reglages && etat.lignes ? { ...etat, reperes: motsReperes(derniersTextes, reglages) } : etat)
      return
    }
    if (m?.type === 'tamis:montrer' && (m.role === 'meilleur' || m.role === 'leger' || m.role === 'image')) {
      montrer(m.role)
      return
    }
    if (m?.type === 'tamis:choisir' && reglages && (m.liste === 'bloques' || m.liste === 'preferes') && typeof m.texte === 'string') {
      ouvrirConfirmation(m.liste, m.texte.slice(0, SELECTION_MAX), reglages, textesLignes())
    }
  })
  void recharger()
}

// Injecté à l'activation puis par l'enregistrement du site : une seule exécution par page.
if (!window.tamisCharge) {
  window.tamisCharge = true
  demarrer()
}
