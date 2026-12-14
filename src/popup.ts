import { LIMITES, motifsSites, normaliserDomaine, siteActif, type Effet, type Reglages } from './core/reglages'
import { ajouterMots, type Liste } from './core/mots'
import type { MotRepere } from './core/reperes'
import type { NomIcone } from './icones'
import type { EtatPage, MessagePage, Role } from './content'
import { t, traduirePage } from './i18n'
import { icone } from './icones'
import { ecrireReglages, lireReglages } from './stockage'
import { verifierVersion, versionDisponible } from './maj'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

const ui = {
  pause: $<HTMLButtonElement>('pause'),
  hote: $('site-nom'),
  etat: $('site-etat'),
  resume: $('site-resume'),
  erreur: $('site-erreur'),
  reperes: $('reperes'),
  listeReperes: $<HTMLUListElement>('liste-reperes'),
  plusReperes: $<HTMLButtonElement>('plus-reperes'),
  activer: $<HTMLButtonElement>('activer'),
  desactiver: $<HTMLButtonElement>('desactiver'),
  effets: [...document.querySelectorAll<HTMLInputElement>('input[name="effet"]')],
}

let reglages: Reglages
let onglet: chrome.tabs.Tab | undefined
let domaine: string | null = null
let tousReperes = false
/** Rang du mot traité : la liste se redessine, le focus revient au mot suivant. */
let rangFocus: number | null = null
const REPERES_VISIBLES = 4

function siteDe(hote: string, r: Reglages): string | undefined {
  return r.sites.find((s) => siteActif(hote, [s]))
}

async function demanderEtat(): Promise<EtatPage | null> {
  if (!onglet?.id) return null
  try {
    return (await chrome.tabs.sendMessage(onglet.id, { type: 'tamis:etat' } satisfies MessagePage)) as EtatPage
  } catch {
    return null
  }
}

async function afficher(): Promise<void> {
  ui.pause.setAttribute('aria-checked', String(reglages.pause))
  for (const r of ui.effets) r.checked = r.value === reglages.effet
  ui.activer.hidden = ui.desactiver.hidden = true
  ui.etat.classList.remove('actif')
  ui.resume.textContent = ''
  ui.reperes.hidden = true
  if (!domaine) {
    ui.hote.textContent = t('pageNonPrise')
    ui.etat.textContent = t('pageNonPriseAide')
    return
  }
  ui.hote.textContent = domaine
  const actif = Boolean(onglet?.url && siteDe(new URL(onglet.url).hostname, reglages))
  if (!actif) {
    ui.etat.textContent = t('inactifSite')
    ui.activer.hidden = false
    return
  }
  ui.desactiver.hidden = false
  ui.etat.textContent = reglages.pause ? t('enPause') : t('actifSite')
  ui.etat.classList.toggle('actif', !reglages.pause)
  if (reglages.pause) return
  // L'analyse se refait après un changement : laisser au script de page le temps d'agir.
  await new Promise((f) => setTimeout(f, 400))
  const e = await demanderEtat()
  if (!e) return
  afficherResume(e)
  afficherReperes(e.reperes ?? [])
}

/** Un choix est un bouton : un clic fait défiler la page jusqu'à sa ligne (14/12/2026). */
function ligneChoix(nom: NomIcone, role: Role, libelle: string, valeur: string): HTMLButtonElement {
  const p = document.createElement('button')
  p.type = 'button'
  p.className = `choix ${role}`
  p.title = t('montrerLigne')
  p.addEventListener('click', () => {
    if (onglet?.id) void chrome.tabs.sendMessage(onglet.id, { type: 'tamis:montrer', role } satisfies MessagePage).catch(() => undefined)
  })
  const l = document.createElement('span')
  l.className = 'libelle'
  l.append(icone(nom, 13), libelle)
  const v = document.createElement('span')
  v.textContent = valeur
  p.append(l, v)
  return p
}

/** État de la page en deux chiffres, puis le meilleur choix sur sa ligne (14/12/2026 : plus lisible qu'une phrase). */
function afficherResume(e: EtatPage): void {
  if (!e.lignes) {
    ui.resume.textContent = t('resumeAucuneLigne')
    return
  }
  const chiffres = document.createElement('dl')
  chiffres.className = 'chiffres'
  for (const [libelle, valeur] of [[t('resumeLignesLibelle'), e.lignes], [t('resumeEcarteesLibelle'), e.ecartees]] as const) {
    const bloc = document.createElement('div')
    const dt = document.createElement('dt')
    dt.textContent = libelle
    const dd = document.createElement('dd')
    dd.textContent = String(valeur)
    bloc.append(dd, dt)
    chiffres.append(bloc)
  }
  const choix = document.createElement('div')
  choix.className = 'choix-page'
  if (e.meilleur) {
    choix.append(ligneChoix('etoile', 'meilleur', t('meilleurChoix'), e.meilleur))
    if (e.leger) choix.append(ligneChoix('leger', 'leger', t('plusLeger'), e.leger))
    if (e.image) choix.append(ligneChoix('image', 'image', t('meilleureImage'), e.image))
  } else {
    const p = document.createElement('p')
    p.textContent = t('resumeAucunMeilleur')
    choix.append(p)
  }
  ui.resume.replaceChildren(chiffres, choix)
}

function bouton(texte: string, classe: string, action: () => void, etiquette?: string): HTMLButtonElement {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = classe
  b.textContent = texte
  if (etiquette) b.setAttribute('aria-label', etiquette)
  b.addEventListener('click', action)
  return b
}

/**
 * Mots des lignes pas encore réglés (14/12/2026) : un clic les range en mots qui écartent
 * ou en bonus, ✕ les ignore pour de bon (liste vidable dans les réglages).
 * Grille à quatre colonnes : les boutons restent alignés quelle que soit la longueur du mot.
 */
function afficherReperes(reperes: MotRepere[]): void {
  ui.reperes.hidden = reperes.length === 0
  const visibles = tousReperes ? reperes : reperes.slice(0, REPERES_VISIBLES)
  ui.listeReperes.replaceChildren(...visibles.map((m, rang) => {
    const li = document.createElement('li')
    const mot = document.createElement('span')
    mot.className = 'mot'
    const code = document.createElement('code')
    code.textContent = m.mot
    code.title = m.mot
    const nb = document.createElement('small')
    nb.textContent = t('reperesLignes', String(m.lignes))
    mot.append(code, nb)
    const fermer = bouton('', 'ignorer', () => void ignorer(m.mot, rang), t('ignorerMot', m.mot))
    fermer.append(icone('fermer', 14))
    li.append(
      mot,
      bouton(t('reperesEcarter'), 'ecarter', () => void ranger('bloques', m.mot, rang), t('reperesEcarterMot', m.mot)),
      bouton(t('reperesBonus'), 'bonus', () => void ranger('preferes', m.mot, rang), t('reperesBonusMot', m.mot)),
      fermer,
    )
    return li
  }))
  const reste = reperes.length - visibles.length
  ui.plusReperes.hidden = reste <= 0 && !tousReperes
  ui.plusReperes.textContent = tousReperes ? t('reperesMoins') : t('reperesPlus', String(reste))
  ui.plusReperes.setAttribute('aria-expanded', String(tousReperes))
  if (rangFocus !== null) {
    const cible = ui.listeReperes.children[Math.min(rangFocus, ui.listeReperes.children.length - 1)]
    // Liste vidée : la section disparaît, le focus va au bouton du site plutôt que se perdre.
    ;(cible?.querySelector('button') ?? ui.desactiver)?.focus()
    rangFocus = null
  }
}

async function ranger(liste: Liste, mot: string, rang: number): Promise<void> {
  const { reglages: nouveaux, ajoutes } = ajouterMots(reglages, liste, [mot])
  if (!ajoutes.length) {
    ui.erreur.textContent = t('stockagePlein')
    return
  }
  rangFocus = rang
  await enregistrer(nouveaux)
}

async function ignorer(mot: string, rang: number): Promise<void> {
  rangFocus = rang
  // Plafond : les plus anciens partent d'abord, la liste tient toujours dans sa clé.
  await enregistrer({ ...reglages, ignores: [...reglages.ignores, mot].slice(-LIMITES.mots) })
}

async function enregistrer(r: Reglages): Promise<void> {
  ui.erreur.textContent = ''
  try {
    reglages = await ecrireReglages(r)
  } catch {
    ui.erreur.textContent = t('erreurEnregistrement')
  }
  await afficher()
}

ui.activer.addEventListener('click', () => {
  if (!domaine || !onglet?.id) return
  const site = domaine
  const id = onglet.id
  // La demande d'accès doit partir directement du clic, avant toute attente.
  chrome.permissions.request({ origins: motifsSites([site]) }).then(async (accorde) => {
    if (!accorde) {
      ui.erreur.textContent = t('accesRefuse')
      return
    }
    await enregistrer({ ...reglages, sites: [...reglages.sites, site] })
    try {
      await chrome.scripting.insertCSS({ target: { tabId: id }, files: ['content.css'] })
      await chrome.scripting.executeScript({ target: { tabId: id }, files: ['content.js'] })
    } catch {
      ui.erreur.textContent = t('rechargerPage')
    }
    await afficher()
  }, () => {
    ui.erreur.textContent = t('accesRefuse')
  })
})

ui.desactiver.addEventListener('click', async () => {
  if (!onglet?.url) return
  const site = siteDe(new URL(onglet.url).hostname, reglages)
  if (!site) return
  await enregistrer({ ...reglages, sites: reglages.sites.filter((s) => s !== site) })
  // L'interrupteur disparaît : le focus passe au bouton qui réactive, au même endroit.
  ui.activer.focus()
  // Rendre l'accès : Tamis ne garde que ce dont il a besoin.
  await chrome.permissions.remove({ origins: motifsSites([site]) }).catch(() => false)
})

ui.plusReperes.addEventListener('click', () => {
  tousReperes = !tousReperes
  void afficher()
})
ui.pause.addEventListener('click', () => void enregistrer({ ...reglages, pause: !reglages.pause }))
for (const r of ui.effets) r.addEventListener('change', () => void enregistrer({ ...reglages, effet: r.value as Effet }))
// Chaque lien ouvre l'onglet voulu de la page des réglages.
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-page]')) {
  b.addEventListener('click', () => void chrome.tabs.create({ url: chrome.runtime.getURL(`options.html#${b.dataset.page}`) }))
}

const maj = {
  bloc: $('maj'),
  titre: $('maj-titre'),
  telecharger: $<HTMLButtonElement>('maj-telecharger'),
  nouveautes: $<HTMLAnchorElement>('maj-nouveautes'),
  etapes: $<HTMLOListElement>('maj-etapes'),
  etape1: $('maj-etape-1'),
  recharger: $<HTMLButtonElement>('maj-recharger'),
  erreur: $('maj-erreur'),
}

/** Carte « nouvelle version » : rien n'est téléchargé sans un clic (14/12/2026). */
async function afficherMaj(): Promise<void> {
  const d = reglages.avisVersion ? await versionDisponible() : null
  maj.bloc.hidden = !d
  if (!d) return
  maj.titre.textContent = t('versionDisponible', d.version)
  maj.nouveautes.href = d.page
  maj.etape1.textContent = t('majEtape1', `Tamis-${d.version}.zip`)
  maj.telecharger.onclick = async () => {
    maj.erreur.textContent = ''
    try {
      const id = await chrome.downloads.download({ url: d.zip, filename: `Tamis-${d.version}.zip`, conflictAction: 'overwrite' })
      maj.etapes.hidden = maj.recharger.hidden = false
      maj.recharger.focus()
      // Le dossier des téléchargements s'ouvre sur le fichier dès qu'il est arrivé.
      const fini = (delta: chrome.downloads.DownloadDelta): void => {
        if (delta.id !== id || delta.state?.current !== 'complete') return
        chrome.downloads.onChanged.removeListener(fini)
        chrome.downloads.show(id)
      }
      chrome.downloads.onChanged.addListener(fini)
    } catch {
      maj.erreur.textContent = t('majErreur')
    }
  }
}

// Recharge Tamis depuis son dossier : la nouvelle version prend effet, les réglages restent.
maj.recharger.addEventListener('click', () => chrome.runtime.reload())

async function init(): Promise<void> {
  traduirePage()
  ;[onglet] = await chrome.tabs.query({ active: true, currentWindow: true })
  const url = onglet?.url ? new URL(onglet.url) : null
  domaine = url && /^https?:$/.test(url.protocol) ? normaliserDomaine(url.hostname) : null
  reglages = await lireReglages()
  await afficher()
  await afficherMaj()
  // Vérification au plus une fois par jour : la carte apparaît si une version vient de sortir.
  void verifierVersion().then(afficherMaj, () => undefined)
}

void init()
