import { LANGUES, langueDuCatalogue, POINTS_RANG, type LangueChoisie } from './core/langues'
import { editeurClasse, nomElement, type EditeurClasse } from './classement-ui'
import {
  CAPACITES_ECRAN, CAPACITES_LECTEUR, CAPACITES_SON, deduire, definitionRetenue, logicielDe, lu, proposer,
  REPONSES_DEPART, reponsesPropres, type Capacite, type Capacites, type Reponses,
} from './core/assistant'
import { ANNEE_MAX, ANNEE_MIN, APPAREILS, LOGICIELS, MARQUES } from './core/materiel'
import type { Reglages } from './core/reglages'
import { formaterGo, t } from './i18n'

const ETAPES = ['ecran', 'lecteur', 'son', 'langue', 'place', 'resume'] as const
type Etape = (typeof ETAPES)[number]
/** Capacités remises à leur valeur déduite quand une réponse de l'étape change. */
const RECALCUL: Record<Etape, readonly Capacite[]> = {
  ecran: [...CAPACITES_ECRAN, ...CAPACITES_SON],
  lecteur: [...CAPACITES_LECTEUR, ...CAPACITES_SON],
  son: CAPACITES_SON,
  langue: [],
  place: [],
  resume: [],
}
const TAILLES_MAX = [null, 5, 10, 20, 50] as const
const CLE_LOCALE = 'assistant'

interface Lien {
  lire: () => Reglages
  enregistrer: (r: Reglages) => Promise<boolean>
  terminer: () => void
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

let reponses: Reponses = { ...REPONSES_DEPART }
/** Corrections de l'utilisateur sur ce qui est déduit. */
const forces = new Map<Capacite, boolean>()
let etape = 0
/** Étape la plus avancée déjà vue : on peut y revenir directement. */
let atteinte = 0

function capacitesFinales(): Capacites {
  const c = deduire(reponses)
  const fin = { ...c }
  for (const k of Object.keys(c) as Capacite[]) fin[k] = forces.get(k) ?? lu(c[k])
  return fin
}

function remplirSelect(id: string, options: readonly [string, string][], valeur: string): void {
  const s = $<HTMLSelectElement>(id)
  s.replaceChildren(...options.map(([v, texte]) => new Option(texte, v)))
  s.value = valeur
}

function remplirChoix(): void {
  remplirSelect('a-marque', MARQUES.map((m) => [m.id, m.nom || t('autreMarque')]), reponses.marque)
  const annees: [string, string][] = []
  for (let a = ANNEE_MAX; a >= ANNEE_MIN; a--) annees.push([String(a), String(a)])
  annees.push(['avant', t('avantAnnee', String(ANNEE_MIN))])
  remplirSelect('a-annee', annees, String(reponses.annee))
  remplirSelect('a-logiciel', LOGICIELS.map((l) => [l.id, l.nom || t('autreLogiciel')]), reponses.logiciel)
  // Noms qui changent selon la langue (« Chromecast avec Google TV » / « with ») : dans les dictionnaires (14/12/2026).
  const traduits: Record<string, string> = {
    'ccgtv-hd': t('appareil_ccgtv_hd'), 'ccgtv-4k': t('appareil_ccgtv_4k'), 'xiaomi-box-s-2': t('appareil_xiaomi_box_s_2'),
    tv: t('appareilTele'),
  }
  remplirSelect('a-appareil', APPAREILS.map((a) => [a.id, a.nom || traduits[a.id] || t('autreAppareil')]), reponses.appareil)
  remplirSelect('a-taille-max', TAILLES_MAX.map((v) => [String(v), v === null ? t('aucuneLimite') : formaterGo(v)]), String(reponses.tailleMax))
}

function cocherRadio(nom: string, valeur: string): void {
  for (const r of document.querySelectorAll<HTMLInputElement>(`input[name="${nom}"]`)) r.checked = r.value === valeur
}

/** Cases « ce que je sais lire », déduites et modifiables, expliquées, avec « à vérifier » si la source manque. */
function afficherDeduit(): void {
  const c = deduire(reponses)
  for (const zone of document.querySelectorAll<HTMLElement>('.deduit')) {
    const cles = (zone.dataset.capacites ?? '').split(' ') as Capacite[]
    zone.replaceChildren()
    const titre = document.createElement('p')
    titre.className = 'deduit-titre'
    titre.textContent = t('deduitTitre')
    zone.append(titre)
    for (const k of cles) {
      const label = document.createElement('label')
      const input = document.createElement('input')
      input.type = 'checkbox'
      input.checked = forces.get(k) ?? lu(c[k])
      input.addEventListener('change', () => {
        forces.set(k, input.checked)
        afficherDeduit()
      })
      const texte = document.createElement('span')
      texte.textContent = t(`cap_${k}`)
      // Explication en mots simples, sous la case et liée à elle pour les lecteurs d'écran.
      const aide = document.createElement('p')
      aide.className = 'aide explication'
      aide.id = `aide-${k}`
      aide.textContent = t(`capAide_${k}`)
      input.setAttribute('aria-describedby', aide.id)
      label.append(input, texte)
      if (forces.has(k) && forces.get(k) !== lu(c[k])) {
        label.append(pastille(t('corrige'), 'corrige'))
      } else if (c[k] === 'a_verifier') {
        label.append(pastille(t('aVerifier'), 'verifier'))
      }
      zone.append(label, aide)
    }
    if (cles.some((k) => c[k] === 'a_verifier')) {
      const note = document.createElement('p')
      note.className = 'aide'
      note.textContent = t('aVerifierAide')
      zone.append(note)
    }
  }
  const l = logicielDe(reponses.logiciel)
  $('a-conversion').textContent = l.conversion ? t('conversionOui', l.nom) : t('conversionNon')
  $('a-son-serveur').textContent = l.conversion ? t('sonServeur', l.nom) : ''
}

function pastille(texte: string, classe: string): HTMLElement {
  const s = document.createElement('span')
  s.className = `pastille-etat ${classe}`
  s.textContent = texte
  return s
}

function ajouterLigne(dl: HTMLElement, terme: string, contenu: Node): void {
  const dt = document.createElement('dt')
  dt.textContent = terme
  const dd = document.createElement('dd')
  dd.append(contenu)
  dl.append(dt, dd)
}

function puces(valeurs: readonly string[]): Node {
  if (!valeurs.length) return document.createTextNode(t('aucun'))
  const ul = document.createElement('ul')
  ul.className = 'puces lecture'
  for (const v of valeurs) {
    const li = document.createElement('li')
    const s = document.createElement('span')
    s.className = 'valeur'
    s.textContent = v
    li.append(s)
    ul.append(li)
  }
  return ul
}

/**
 * Mots regroupés par exceptions communes (14/12/2026) : six mots HDR et DV avec les
 * mêmes six exceptions se lisent mieux en un groupe qu'en six puces répétées.
 */
function parExceptions(r: Reglages): Node {
  const groupes = new Map<string, { sauf: string[]; mots: string[] }>()
  for (const x of r.bloques) {
    const cle = x.sauf.join('\u0000')
    const g = groupes.get(cle) ?? { sauf: x.sauf, mots: [] }
    g.mots.push(x.mot)
    groupes.set(cle, g)
  }
  const zone = document.createElement('div')
  zone.className = 'groupes'
  for (const g of groupes.values()) {
    const bloc = document.createElement('div')
    bloc.append(puces(g.mots))
    if (g.sauf.length) {
      const p = document.createElement('p')
      p.className = 'aide'
      p.textContent = t('saufGroupe', g.sauf.join(', '))
      bloc.append(p)
    }
    zone.append(bloc)
  }
  return zone
}

let editeur: EditeurClasse | null = null

/**
 * Langues de départ quand rien n'est encore choisi (14/12/2026) : celle du navigateur,
 * plus la version originale pour le français. Chacun change ensuite à sa guise.
 */
function languesDuNavigateur(): LangueChoisie[] {
  const code = chrome.i18n.getUILanguage().toLowerCase()
  const ids = code.startsWith('fr') ? [code === 'fr-ca' ? 'fr-qc' : 'fr-fr', 'vo'] : [code.split('-')[0] ?? '']
  return ids.map(langueDuCatalogue).filter((l) => l !== null)
}

function afficherResume(lien: Lien): void {
  const prop = proposer(reponses, capacitesFinales(), lien.lire())
  const dl = $('a-resume')
  dl.replaceChildren()
  ajouterLigne(dl, t('motsBloques'), parExceptions(prop))
  ajouterLigne(dl, t('langues'), document.createTextNode(prop.langues.length ? prop.langues.map((l, i) => `${i + 1}. ${nomElement('langues', l)}`).join(' · ') : t('languesVide')))
  // Codecs et sources dits en clair : le détail se règle ensuite dans les réglages.
  ajouterLigne(dl, t('codecs'), document.createTextNode(prop.codecs.map((c, i) => `${i + 1}. ${nomElement('codecs', c)}`).join(' · ') || t('codecsVide')))
  ajouterLigne(dl, t('sources'), document.createTextNode(reponses.garder ? t('sourcesGardees') : t('sourcesDepart')))
  if (definitionRetenue(reponses) === '2160') ajouterLigne(dl, t('hdr4kResume'), document.createTextNode(prop.hdr4k ? t('oui') : t('non')))
  if (prop.preferes.length) ajouterLigne(dl, t('motsBonus'), puces(prop.preferes))
  ajouterLigne(dl, t('ecran'), document.createTextNode(t(`ecran_${definitionRetenue(reponses)}`)))
  ajouterLigne(dl, t('priorite'), document.createTextNode(t(`priorite_${reponses.priorite}`)))
  ajouterLigne(dl, t('tailleMax'), document.createTextNode(reponses.tailleMax === null ? t('aucuneLimite') : formaterGo(reponses.tailleMax)))
}

/** Va à une étape et y place le focus, pour qu'un lecteur d'écran annonce son titre. */
function allerA(i: number, lien: Lien): void {
  etape = i
  atteinte = Math.max(atteinte, i)
  afficherEtapes(lien)
  document.querySelector<HTMLElement>(`.etape[data-etape="${ETAPES[etape]}"] legend h3`)?.focus()
}

function afficherEtapes(lien: Lien): void {
  const ol = $('etapes')
  ol.replaceChildren()
  ETAPES.forEach((e, i) => {
    const li = document.createElement('li')
    if (i < etape) li.className = 'faite'
    if (i === etape) {
      li.setAttribute('aria-current', 'step')
      li.textContent = t(`etape_${e}`)
    } else if (i <= atteinte) {
      // 14/12/2026 : une étape déjà vue se rouvre d'un clic sur son nom, sans tout refaire.
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = t(`etape_${e}`)
      b.addEventListener('click', () => allerA(i, lien))
      li.append(b)
    } else {
      li.textContent = t(`etape_${e}`)
    }
    ol.append(li)
  })
  for (const f of document.querySelectorAll<HTMLElement>('.etape')) f.hidden = f.dataset.etape !== ETAPES[etape]
  $<HTMLButtonElement>('a-precedent').hidden = etape === 0
  $('a-suivant').textContent = etape === ETAPES.length - 1 ? t('appliquer') : t('suivant')
  if (ETAPES[etape] === 'resume') afficherResume(lien)
}

function changer(e: Etape, maj: Partial<Reponses>): void {
  reponses = reponsesPropres({ ...reponses, ...maj })
  for (const k of RECALCUL[e]) forces.delete(k)
  afficherDeduit()
}

export async function brancherAssistant(lien: Lien): Promise<void> {
  // Dernières réponses, gardées sur cet appareil : relancer l'assistant ne repart pas de zéro.
  const stock = (await chrome.storage.local.get(CLE_LOCALE).catch(() => ({}))) as Record<string, unknown>
  const memo = stock[CLE_LOCALE] as Partial<Reponses> | undefined
  reponses = reponsesPropres(memo ?? {})
  if (!memo) reponses = reponsesPropres({ ...reponses, langues: languesDuNavigateur() })
  remplirChoix()
  cocherRadio('a-definition', reponses.definition)
  cocherRadio('a-son', reponses.son)
  editeur = editeurClasse(
    $('a-langues-editeur'),
    { genre: 'langues', famille: LANGUES, prefixe: 'a-langues', points: (i) => POINTS_RANG[i] ?? 0 },
    (langues) => changer('langue', { langues }),
  )
  editeur.afficher(reponses.langues)
  cocherRadio('a-priorite', reponses.priorite)
  $<HTMLInputElement>('a-garder').checked = reponses.garder

  $('a-marque').addEventListener('change', (e) => changer('ecran', { marque: (e.target as HTMLSelectElement).value }))
  $('a-annee').addEventListener('change', (e) => {
    const v = (e.target as HTMLSelectElement).value
    // « Avant 2014 » : les capacités de 2014, les plus prudentes.
    changer('ecran', { annee: v === 'avant' ? ANNEE_MIN : Number(v) })
  })
  $('a-logiciel').addEventListener('change', (e) => changer('lecteur', { logiciel: (e.target as HTMLSelectElement).value }))
  $('a-appareil').addEventListener('change', (e) => changer('lecteur', { appareil: (e.target as HTMLSelectElement).value }))
  $('a-taille-max').addEventListener('change', (e) => {
    const v = (e.target as HTMLSelectElement).value
    changer('place', { tailleMax: v === 'null' ? null : Number(v) })
  })
  const radios: [string, Etape, keyof Reponses][] = [
    ['a-definition', 'ecran', 'definition'], ['a-son', 'son', 'son'], ['a-priorite', 'place', 'priorite'],
  ]
  for (const [nom, e, cle] of radios) {
    for (const r of document.querySelectorAll<HTMLInputElement>(`input[name="${nom}"]`)) {
      r.addEventListener('change', () => changer(e, { [cle]: r.value }))
    }
  }
  $<HTMLInputElement>('a-garder').addEventListener('change', (e) => {
    changer('resume', { garder: (e.target as HTMLInputElement).checked })
    afficherResume(lien)
  })

  $('a-precedent').addEventListener('click', () => allerA(Math.max(0, etape - 1), lien))
  $('form-assistant').addEventListener('submit', async (e) => {
    e.preventDefault()
    if (etape < ETAPES.length - 1) {
      allerA(etape + 1, lien)
      return
    }
    const prop = proposer(reponses, capacitesFinales(), lien.lire())
    await chrome.storage.local.set({ [CLE_LOCALE]: reponses }).catch(() => undefined)
    if (await lien.enregistrer(prop)) {
      etape = 0
      atteinte = 0
      afficherEtapes(lien)
      lien.terminer()
    }
  })
  for (const h of document.querySelectorAll<HTMLElement>('.etape legend h3')) h.tabIndex = -1
  afficherDeduit()
  afficherEtapes(lien)
}
