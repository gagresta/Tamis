import { ajouterMots, changerExceptions, decouper, motsDe, retirerMot, type Liste } from './core/mots'
import { tailleConseillee } from './core/note'
import {
  LIMITES, lireSaisieTaille, motifsSites, nettoyer, normaliserDomaine, tientDansStockage,
  type Ecran, type Effet, type Priorite, type Reglages,
} from './core/reglages'
import { formaterGo, t, traduirePage } from './i18n'
import { exporter, lireImport, nomFichier } from './core/sauvegarde'
import { brancherAssistant } from './assistant-ui'
import { icone } from './icones'
import { brancherOnglets } from './onglets'
import { editeurClasse, type ConfigEditeur, type EditeurClasse } from './classement-ui'
import { CODECS, codecsDepart, pointsCodec, pointsSource, SOURCES, sourcesDepart } from './core/formats'
import { LANGUES, POINTS_RANG } from './core/langues'
import { normaliser } from './core/texte'
import { ecrireReglages, lireReglages, surChangement } from './stockage'

type ListePuces = Liste | 'sites' | 'separateurs' | 'ignores'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
let reglages: Reglages
let minuterieStatut: ReturnType<typeof setTimeout> | undefined
/** Mot qui écarte dont le panneau des exceptions est ouvert. */
let motOuvert: string | null = null
/** Éditeurs des listes classées, par clé de réglage. */
const editeurs: Partial<Record<'langues' | 'codecs' | 'sources', EditeurClasse>> = {}

function annoncer(texte: string): void {
  const s = $('statut')
  s.textContent = texte
  clearTimeout(minuterieStatut)
  minuterieStatut = setTimeout(() => (s.textContent = ''), 2500)
}

async function enregistrer(r: Reglages): Promise<boolean> {
  try {
    reglages = await ecrireReglages(r)
    afficher()
    annoncer(t('enregistre'))
    return true
  } catch {
    annoncer(t('erreurEnregistrement'))
    return false
  }
}

function libelleValeur(liste: ListePuces, v: string): string {
  return liste === 'separateurs' && v === ' ' ? t('espace') : v
}

function valeursListe(liste: ListePuces): string[] {
  return liste === 'bloques' || liste === 'preferes' ? motsDe(reglages, liste) : reglages[liste]
}

/**
 * Mot qui écarte : la puce est un bouton qui ouvre ses exceptions (14/12/2026), pour
 * écrire « HDR sauf 2160p, 4K, UHD » sans case en dur ni syntaxe à retenir.
 */
function boutonRegle(mot: string): HTMLButtonElement {
  const sauf = reglages.bloques.find((x) => x.mot === mot)?.sauf ?? []
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'valeur regle'
  b.setAttribute('aria-expanded', String(motOuvert === mot))
  b.setAttribute('aria-controls', 'exceptions')
  b.textContent = mot
  if (sauf.length) {
    const e = document.createElement('span')
    e.className = 'sauf'
    // Deux exceptions visibles, le reste compté : la liste complète est dans le panneau.
    const vues = sauf.length > 3 ? `${sauf.slice(0, 2).join(', ')} +${sauf.length - 2}` : sauf.join(', ')
    e.textContent = ` ${t('saufListe', vues)}`
    b.append(e)
  }
  b.title = t('modifierExceptions', mot)
  b.addEventListener('click', () => {
    motOuvert = motOuvert === mot ? null : mot
    afficher()
    if (motOuvert) $('ajout-exception').focus()
  })
  return b
}

function afficherExceptions(): void {
  const panneau = $('exceptions')
  const regle = reglages.bloques.find((x) => x.mot === motOuvert)
  if (!regle) motOuvert = null
  panneau.hidden = !regle
  if (!regle) return
  $('exceptions-titre').textContent = t('exceptionsTitre', regle.mot)
  const ul = $<HTMLUListElement>('liste-exceptions')
  ul.replaceChildren()
  if (!regle.sauf.length) {
    const li = document.createElement('li')
    li.className = 'vide'
    li.textContent = t('vide_exceptions')
    ul.append(li)
  }
  for (const e of regle.sauf) {
    const li = document.createElement('li')
    const v = document.createElement('span')
    v.className = 'valeur'
    v.textContent = e
    const retirer = document.createElement('button')
    retirer.type = 'button'
    retirer.append(icone('fermer', 14))
    retirer.setAttribute('aria-label', t('retirer', e))
    retirer.addEventListener('click', () => {
      void enregistrer(changerExceptions(reglages, regle.mot, regle.sauf.filter((x) => x !== e)))
      $('ajout-exception').focus()
    })
    li.append(v, retirer)
    ul.append(li)
  }
}

function brancherExceptions(): void {
  const champ = $<HTMLInputElement>('ajout-exception')
  const zone = $('erreur-exception')
  const signaler = (texte: string) => {
    zone.textContent = texte
    champ.setAttribute('aria-invalid', String(Boolean(texte)))
  }
  champ.addEventListener('input', () => signaler(''))
  $('form-exception').addEventListener('submit', async (e) => {
    e.preventDefault()
    const regle = reglages.bloques.find((x) => x.mot === motOuvert)
    if (!regle) return
    if (!champ.value.trim()) return signaler(t('champVide'))
    const mots = decouper(champ.value, reglages.separateurs)
    if (!mots.length) return signaler(t('motInvalide', String(LIMITES.motLongueur)))
    if (regle.sauf.length >= LIMITES.exceptions) return signaler(t('limiteExceptions', String(LIMITES.exceptions)))
    const avant = regle.sauf.length
    const nouveaux = changerExceptions(reglages, regle.mot, [...regle.sauf, ...mots])
    if (!tientDansStockage(nouveaux)) return signaler(t('stockagePlein'))
    const apres = nouveaux.bloques.find((x) => x.mot === regle.mot)?.sauf.length ?? avant
    if (apres === avant) return signaler(t('motDejaPresent'))
    if (await enregistrer(nouveaux)) champ.value = ''
  })
  $('exceptions').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') $('fermer-exceptions').click()
  })
  $('fermer-exceptions').addEventListener('click', () => {
    const mot = motOuvert
    motOuvert = null
    afficher()
    // Le focus revient sur la puce qui a ouvert le panneau.
    const puce = [...document.querySelectorAll<HTMLButtonElement>('#bloques .regle')].find((b) => b.firstChild?.textContent === mot)
    puce?.focus()
  })
}

/** Puces d'une liste, chacune avec son bouton « Retirer ». Composant commun aux quatre listes. */
function afficherPuces(liste: ListePuces): void {
  const ul = $<HTMLUListElement>(liste)
  const valeurs = valeursListe(liste)
  ul.replaceChildren()
  if (!valeurs.length) {
    const li = document.createElement('li')
    li.className = 'vide'
    li.textContent = t(`vide_${liste}`)
    ul.append(li)
    return
  }
  for (const v of valeurs) {
    const li = document.createElement('li')
    let valeur: HTMLElement
    if (liste === 'bloques') {
      valeur = boutonRegle(v)
    } else {
      valeur = document.createElement('span')
      valeur.className = 'valeur'
      valeur.textContent = libelleValeur(liste, v)
    }
    const retirer = document.createElement('button')
    retirer.type = 'button'
    retirer.append(icone('fermer', 14))
    retirer.setAttribute('aria-label', t('retirer', libelleValeur(liste, v)))
    retirer.addEventListener('click', () => void retirerValeur(liste, v))
    li.append(valeur, retirer)
    ul.append(li)
  }
}

async function retirerValeur(liste: ListePuces, v: string): Promise<void> {
  if (liste === 'bloques' || liste === 'preferes') {
    await enregistrer(retirerMot(reglages, liste, v))
  } else if (liste === 'ignores') {
    // Pas de champ d'ajout : un mot ignoré se choisit dans la fenêtre, le focus reste sur la liste.
    await enregistrer({ ...reglages, ignores: reglages.ignores.filter((m) => m !== v) })
    $('ignores').querySelector<HTMLButtonElement>('button')?.focus()
    return
  } else if (liste === 'separateurs') {
    if (reglages.separateurs.length <= 1) return erreur('separateurs', t('separateurDernier'))
    await enregistrer({ ...reglages, separateurs: reglages.separateurs.filter((s) => s !== v) })
  } else {
    if (await enregistrer({ ...reglages, sites: reglages.sites.filter((s) => s !== v) })) {
      await chrome.permissions.remove({ origins: motifsSites([v]) }).catch(() => false)
    }
  }
  $(`ajout-${liste}`).focus()
}

function erreur(liste: string, texte: string): void {
  $(`erreur-${liste}`).textContent = texte
  $(`ajout-${liste}`).setAttribute('aria-invalid', String(Boolean(texte)))
}

function ajouterSite(saisie: string, champ: HTMLInputElement): void {
  const site = normaliserDomaine(saisie)
  if (!site) return erreur('sites', t('siteInvalide'))
  if (reglages.sites.includes(site)) return erreur('sites', t('siteDejaPresent'))
  if (reglages.sites.length >= LIMITES.sites) return erreur('sites', t('limiteSites', String(LIMITES.sites)))
  // La demande d'accès doit partir directement du clic, avant toute attente.
  chrome.permissions.request({ origins: motifsSites([site]) }).then(async (accorde) => {
    if (!accorde) return erreur('sites', t('accesRefuse'))
    if (await enregistrer({ ...reglages, sites: [...reglages.sites, site] })) champ.value = ''
  }, () => erreur('sites', t('accesRefuse')))
}

async function ajouterMotsSaisis(liste: Liste, saisie: string, champ: HTMLInputElement): Promise<void> {
  const mots = decouper(saisie, reglages.separateurs)
  if (!mots.length) return erreur(liste, t('motInvalide', String(LIMITES.motLongueur)))
  const { reglages: nouveaux, ajoutes } = ajouterMots(reglages, liste, mots)
  if (!ajoutes.length) {
    const actuels = new Set(motsDe(reglages, liste).map(normaliser))
    if (actuels.size >= LIMITES.mots) return erreur(liste, t('limiteMots', String(LIMITES.mots)))
    // Rien d'ajouté alors qu'un mot est nouveau : c'est la place qui manque.
    return erreur(liste, mots.some((m) => !actuels.has(normaliser(m))) ? t('stockagePlein') : t('motDejaPresent'))
  }
  if (!(await enregistrer(nouveaux))) return
  champ.value = ''
  // 14/12/2026 : un seul mot qui écarte ajouté → son panneau d'exceptions s'ouvre aussitôt,
  // pour écrire « HDR sauf 2160p… » sans revenir dessus. Échap ou Fermer le referme.
  if (liste === 'bloques' && ajoutes.length === 1) {
    motOuvert = nouveaux.bloques.find((r) => normaliser(r.mot) === normaliser(ajoutes[0]!))?.mot ?? null
    afficher()
    if (motOuvert) $('ajout-exception').focus()
  }
}

async function ajouterSeparateur(saisie: string, champ: HTMLInputElement): Promise<void> {
  const c = saisie === ' ' ? ' ' : saisie.trim()
  const propre = nettoyer({ ...reglages, separateurs: [c] }).separateurs
  if ([...c].length !== 1 || propre[0] !== c) return erreur('separateurs', t('separateurInvalide'))
  if (reglages.separateurs.includes(c)) return erreur('separateurs', t('separateurDejaPresent'))
  if (reglages.separateurs.length >= LIMITES.separateurs) return erreur('separateurs', t('limiteSeparateurs', String(LIMITES.separateurs)))
  if (await enregistrer({ ...reglages, separateurs: [...reglages.separateurs, c] })) champ.value = ''
}

function brancherAjouts(): void {
  for (const form of document.querySelectorAll<HTMLFormElement>('form.ajout')) {
    // Les formulaires n'existent que pour ces listes (pas pour les mots ignorés).
    const liste = form.dataset.liste as Exclude<ListePuces, 'ignores'>
    const champ = form.querySelector('input') as HTMLInputElement
    champ.addEventListener('input', () => erreur(liste, ''))
    form.addEventListener('submit', (e) => {
      e.preventDefault()
      const saisie = champ.value
      if (liste !== 'separateurs' && !saisie.trim()) return erreur(liste, t('champVide'))
      if (liste === 'separateurs' && !saisie) return erreur(liste, t('champVide'))
      if (liste === 'sites') ajouterSite(saisie, champ)
      else if (liste === 'separateurs') void ajouterSeparateur(saisie, champ)
      else void ajouterMotsSaisis(liste, saisie, champ)
    })
  }
}

function brancherTaille(id: 'taille-ideale' | 'taille-max', cle: 'tailleIdeale' | 'tailleMax'): void {
  const champ = $<HTMLInputElement>(id)
  const zone = $(id === 'taille-ideale' ? 'erreur-ideale' : 'erreur-max')
  champ.addEventListener('change', () => {
    const v = lireSaisieTaille(champ.value)
    const vide = v === null && cle === 'tailleIdeale'
    champ.setAttribute('aria-invalid', String(v === undefined || vide))
    if (v === undefined || vide) {
      zone.textContent = vide ? t('tailleObligatoire') : t('tailleInvalide', String(LIMITES.tailleGo))
      return
    }
    zone.textContent = ''
    void enregistrer({ ...reglages, [cle]: v })
  })
}

function brancherChoix<K extends 'effet' | 'ecran' | 'priorite' | 'frequenceVersion'>(nom: K): void {
  for (const r of document.querySelectorAll<HTMLInputElement>(`input[name="${nom}"]`)) {
    r.addEventListener('change', () => {
      const suivant = { ...reglages, [nom]: r.value as Reglages[K] }
      // 14/12/2026 : changer d'écran ou de priorité reprend la taille conseillée correspondante.
      if (nom === 'ecran' || nom === 'priorite') suivant.tailleIdeale = tailleConseillee(suivant.ecran, suivant.priorite)
      void enregistrer(suivant)
    })
  }
}

function cocher(nom: string, valeur: string): void {
  for (const r of document.querySelectorAll<HTMLInputElement>(`input[name="${nom}"]`)) r.checked = r.value === valeur
}

function afficher(): void {
  $('pause').setAttribute('aria-checked', String(reglages.pause))
  $<HTMLInputElement>('trier').checked = reglages.trier
  $<HTMLInputElement>('avis-version').checked = reglages.avisVersion
  $<HTMLInputElement>('hdr4k').checked = reglages.hdr4k
  cocher('frequenceVersion', reglages.frequenceVersion)
  $('frequence').toggleAttribute('disabled', !reglages.avisVersion)
  $('aide-version').textContent = t('avisVersionAide', chrome.runtime.getManifest().version)
  for (const l of ['sites', 'bloques', 'preferes', 'separateurs', 'ignores'] as const) afficherPuces(l)
  afficherExceptions()
  cocher('effet', reglages.effet satisfies Effet)
  cocher('ecran', reglages.ecran satisfies Ecran)
  cocher('priorite', reglages.priorite satisfies Priorite)
  for (const cle of ['langues', 'codecs', 'sources'] as const) editeurs[cle]?.afficher(reglages[cle])
  const conseil = tailleConseillee(reglages.ecran, reglages.priorite)
  const ideale = $<HTMLInputElement>('taille-ideale')
  const max = $<HTMLInputElement>('taille-max')
  // Ne pas écraser une saisie en cours ou refusée : l'utilisateur doit pouvoir la corriger.
  const libre = (c: HTMLInputElement) => document.activeElement !== c && c.getAttribute('aria-invalid') !== 'true'
  if (libre(ideale)) ideale.value = String(reglages.tailleIdeale)
  if (libre(max)) max.value = reglages.tailleMax === null ? '' : String(reglages.tailleMax)
  $('aide-ideale').textContent = t('tailleIdealeAide', formaterGo(conseil))
}

function exporterReglages(): void {
  const maintenant = new Date()
  const url = URL.createObjectURL(new Blob([exporter(reglages, maintenant)], { type: 'application/json' }))
  const lien = document.createElement('a')
  lien.href = url
  lien.download = nomFichier(maintenant)
  lien.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  annoncer(t('exporte'))
}

/**
 * Import en deux temps (14/12/2026) : lecture du fichier, puis confirmation. Le clic sur
 * « Remplacer » sert aussi à demander l'accès aux sites importés : le navigateur exige
 * un clic pour cette demande, et la sélection du fichier n'en est plus un.
 */
function brancherImport(): void {
  const fichier = $<HTMLInputElement>('fichier-import')
  const zone = $('erreur-import')
  const dialogue = $<HTMLDialogElement>('confirmer-import')
  let importes: Reglages | null = null

  $('importer').addEventListener('click', () => {
    zone.textContent = ''
    fichier.value = ''
    fichier.click()
  })

  fichier.addEventListener('change', async () => {
    const f = fichier.files?.[0]
    if (!f) return
    let texte: string
    try {
      texte = await f.text()
    } catch {
      zone.textContent = t('importErreur_lecture')
      return
    }
    const r = lireImport(texte)
    if (!r.ok) {
      zone.textContent = t(`importErreur_${r.erreur}`)
      return
    }
    importes = r.reglages
    $('resume-import').textContent = t(
      'importResume',
      String(importes.sites.length),
      String(importes.bloques.length),
      String(importes.preferes.length),
    )
    dialogue.showModal()
  })

  $('remplacer').addEventListener('click', (e) => {
    if (!importes) return
    e.preventDefault()
    const choisis = importes
    dialogue.close()
    // Les sites s'ajoutent à ceux déjà activés (14/12/2026) : un fichier sans site ne doit
    // pas éteindre Tamis là où il marche, ni lui retirer l'accès accordé.
    const nouveaux = choisis.sites.filter((site) => !reglages.sites.includes(site))
    const demande = nouveaux.length ? chrome.permissions.request({ origins: motifsSites(nouveaux) }) : Promise.resolve(true)
    demande.then(async (accorde) => {
      const sites = accorde ? [...reglages.sites, ...nouveaux] : reglages.sites
      if (await enregistrer({ ...choisis, sites })) annoncer(accorde ? t('importTermine') : t('importSansSites'))
    }, () => (zone.textContent = t('accesRefuse')))
  })
}

async function init(): Promise<void> {
  traduirePage()
  brancherOnglets()
  brancherAjouts()
  brancherExceptions()
  // Sommaire du mode d'emploi : défiler sans toucher l'adresse, qui choisit l'onglet ouvert.
  const liens = [...document.querySelectorAll<HTMLAnchorElement>('.sommaire a')]
  // Le chapitre en cours de lecture est repéré dans le sommaire (sans boucle : l'observateur prévient).
  const surligner = (id: string) => {
    for (const l of liens) {
      if (l.hash === `#${id}`) l.setAttribute('aria-current', 'true')
      else l.removeAttribute('aria-current')
    }
  }
  // Chapitre lu = dernier titre passé sous le tiers haut de l'écran (huit titres mesurés par
  // défilement : coût négligeable, et juste même quand l'onglet n'est pas au premier plan).
  const titres = liens.map((l) => document.getElementById(l.hash.slice(1))).filter((x) => x !== null)
  const suivre = () => {
    if ($('panneau-aide').hidden) return
    const seuil = innerHeight / 3
    // Tout en bas, les derniers chapitres, trop courts, n'atteignent jamais le tiers haut.
    const enBas = innerHeight + scrollY >= document.documentElement.scrollHeight - 2
    const passe = enBas ? titres : titres.filter((h) => h.getBoundingClientRect().top <= seuil)
    surligner((passe[passe.length - 1] ?? titres[0])?.id ?? '')
  }
  addEventListener('scroll', suivre, { passive: true })
  suivre()
  for (const a of liens) {
    a.addEventListener('click', (e) => {
      e.preventDefault()
      const titre = document.getElementById(a.hash.slice(1))
      titre?.scrollIntoView({ block: 'start' })
      titre?.focus({ preventScroll: true })
      surligner(a.hash.slice(1))
    })
  }
  const configs: Record<'langues' | 'codecs' | 'sources', ConfigEditeur> = {
    langues: { genre: 'langues', famille: LANGUES, prefixe: 'r-langues', points: (i) => POINTS_RANG[i] ?? 0 },
    codecs: { genre: 'codecs', famille: CODECS, prefixe: 'r-codecs', points: pointsCodec, depart: codecsDepart },
    sources: { genre: 'sources', famille: SOURCES, prefixe: 'r-sources', points: pointsSource, depart: sourcesDepart },
  }
  for (const cle of ['langues', 'codecs', 'sources'] as const) {
    editeurs[cle] = editeurClasse($(`${cle}-editeur`), configs[cle], (liste) => enregistrer(nettoyer({ ...reglages, [cle]: liste })))
  }
  brancherTaille('taille-ideale', 'tailleIdeale')
  brancherTaille('taille-max', 'tailleMax')
  brancherChoix('effet')
  brancherChoix('ecran')
  brancherChoix('priorite')
  brancherChoix('frequenceVersion')
  $('exporter').addEventListener('click', exporterReglages)
  const trier = $<HTMLInputElement>('trier')
  trier.addEventListener('change', () => void enregistrer({ ...reglages, trier: trier.checked }))
  const avis = $<HTMLInputElement>('avis-version')
  avis.addEventListener('change', () => void enregistrer({ ...reglages, avisVersion: avis.checked }))
  const hdr4k = $<HTMLInputElement>('hdr4k')
  hdr4k.addEventListener('change', () => void enregistrer({ ...reglages, hdr4k: hdr4k.checked }))
  brancherImport()
  $('pause').addEventListener('click', () => void enregistrer({ ...reglages, pause: !reglages.pause }))
  reglages = await lireReglages()
  afficher()
  await brancherAssistant({
    lire: () => reglages,
    enregistrer,
    terminer: () => {
      location.hash = '#reglages'
      annoncer(t('assistantApplique'))
    },
  })
  // Mots ajoutés par le clic droit pendant que la page est ouverte.
  surChangement(async () => {
    reglages = await lireReglages()
    afficher()
  })
}

void init()
