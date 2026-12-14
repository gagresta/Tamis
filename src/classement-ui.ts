import { duCatalogue, elementsPropres, idAutreLibre, type ElementClasse, type Famille } from './core/classement'
import { normaliser } from './core/texte'
import { t } from './i18n'
import { icone } from './icones'

/** Préfixe des clés de texte d'une famille : « langues » donne languesAjouter, langue_fr_fr… */
export type Genre = 'langues' | 'codecs' | 'sources'
const SINGULIER: Record<Genre, string> = { langues: 'langue', codecs: 'codec', sources: 'source' }

/** Nom affiché : traduit pour le catalogue, tel que saisi pour « Autre ». */
export function nomElement(genre: Genre, e: ElementClasse): string {
  return e.nom ?? t(`${SINGULIER[genre]}_${e.id.replace(/-/g, '_')}`)
}

export interface ConfigEditeur {
  genre: Genre
  famille: Famille
  /** Préfixe des identifiants HTML (« r-langues », « a-codecs »…), unique dans la page. */
  prefixe: string
  points: (rang: number) => number
  /** Ordre de départ : affiche « Revenir à l'ordre de départ ». */
  depart?: () => ElementClasse[]
}

export interface EditeurClasse {
  afficher(liste: readonly ElementClasse[]): void
}

function el<K extends keyof HTMLElementTagNameMap>(balise: K, classe = '', texte = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(balise)
  if (classe) e.className = classe
  if (texte) e.textContent = texte
  return e
}

function boutonIcone(nom: 'fermer' | 'haut' | 'bas', etiquette: string, action: () => void): HTMLButtonElement {
  const b = el('button', 'icone-seule')
  b.type = 'button'
  b.setAttribute('aria-label', etiquette)
  if (nom === 'fermer') b.append(icone('fermer', 14))
  else b.textContent = nom === 'haut' ? '↑' : '↓'
  b.addEventListener('click', action)
  return b
}

/**
 * Éditeur de liste classée (14/12/2026), commun aux langues, codecs et sources, dans les
 * réglages comme dans l'assistant : flèches pour l'ordre, un clic sur un élément ouvre ses
 * mots, comme les exceptions d'un mot qui écarte. `changer` enregistre ; l'éditeur se
 * redessine ensuite.
 */
export function editeurClasse(racine: HTMLElement, c: ConfigEditeur, changer: (l: ElementClasse[]) => unknown): EditeurClasse {
  const { genre, famille, prefixe } = c
  const nomDe = (e: ElementClasse): string => nomElement(genre, e)
  const ids = Object.keys(famille.catalogue)
  const propres = (v: unknown): ElementClasse[] => elementsPropres(v, famille)
  let liste: ElementClasse[] = []
  let ouverte: string | null = null
  /** Élément à refocaliser après le prochain dessin (sélecteur dans la racine). */
  let focus: string | null = null

  const ol = el('ol', 'liste-classee')
  const ajout = el('div', 'ajout-classe')
  const choix = el('select')
  choix.id = `${prefixe}-ajout`
  const libelleChoix = el('label', 'sr', t(`${genre}Ajouter`))
  libelleChoix.htmlFor = choix.id
  const nom = el('input')
  nom.type = 'text'
  nom.id = `${prefixe}-nom`
  nom.maxLength = famille.nomLongueur
  nom.placeholder = t(`${genre}AutreNom`)
  nom.setAttribute('aria-label', t(`${genre}AutreNom`))
  nom.autocomplete = 'off'
  const bouton = el('button', '', t('ajouter'))
  bouton.type = 'button'
  const erreur = el('p', 'erreur')
  erreur.id = `${prefixe}-erreur`
  erreur.setAttribute('role', 'alert')
  nom.setAttribute('aria-describedby', erreur.id)
  ajout.append(libelleChoix, choix, nom, bouton)
  const ordreDepart = el('button', 'discret', t('listeOrdreDepart'))
  ordreDepart.type = 'button'
  const pied = el('div', 'pied-classe')
  if (c.depart) pied.append(ordreDepart)
  racine.replaceChildren(ol, ajout, erreur, pied)

  function envoyer(nouveaux: ElementClasse[], cible: string | null): void {
    liste = propres(nouveaux)
    focus = cible
    afficher(liste)
    void changer(liste)
  }

  function deplacer(i: number, sens: -1 | 1): void {
    const copie = [...liste]
    const [l] = copie.splice(i, 1)
    copie.splice(i + sens, 0, l!)
    envoyer(copie, `[data-element="${l!.id}"] .nom-classe`)
  }

  function changerMots(id: string, mots: string[], cible: string): void {
    envoyer(liste.map((l) => (l.id === id ? { ...l, mots } : l)), cible)
  }

  function panneau(l: ElementClasse): HTMLElement {
    const p = el('div', 'exceptions')
    p.id = `${prefixe}-mots-${l.id}`
    p.setAttribute('role', 'group')
    const titre = el('p', 'exceptions-titre', t('listeMotsTitre', nomDe(l)))
    titre.id = `${p.id}-titre`
    p.setAttribute('aria-labelledby', titre.id)
    const aide = el('p', 'aide', t(`${genre}MotsAide`))
    const puces = el('ul', 'puces')
    if (!l.mots.length) puces.append(el('li', 'vide', t('listeAucunMot')))
    for (const mot of l.mots) {
      const li = el('li')
      li.append(el('span', 'valeur', mot), boutonIcone('fermer', t('retirer', mot), () => changerMots(l.id, l.mots.filter((m) => m !== mot), `#${p.id} input`)))
      puces.append(li)
    }
    const form = el('form', 'ajout')
    form.noValidate = true
    const champ = el('input')
    champ.type = 'text'
    champ.id = `${p.id}-champ`
    champ.maxLength = famille.motLongueur
    champ.placeholder = t(`${genre}MotExemple`)
    champ.autocomplete = 'off'
    champ.spellcheck = false
    const lib = el('label', 'sr', t('ajouterMot'))
    lib.htmlFor = champ.id
    const err = el('p', 'erreur')
    err.id = `${p.id}-erreur`
    champ.setAttribute('aria-describedby', err.id)
    const ok = el('button', '', t('ajouter'))
    ok.type = 'submit'
    form.append(lib, champ, ok)
    form.addEventListener('submit', (e) => {
      e.preventDefault()
      const mot = champ.value.trim()
      if (!mot) return void (err.textContent = t('champVide'))
      if (mot.length > famille.motLongueur) return void (err.textContent = t('motInvalide', String(famille.motLongueur)))
      if (l.mots.some((m) => normaliser(m) === normaliser(mot))) return void (err.textContent = t('motDejaPresent'))
      if (l.mots.length >= famille.mots) return void (err.textContent = t('limiteMots', String(famille.mots)))
      changerMots(l.id, [...l.mots, mot], `#${p.id} input`)
    })
    champ.addEventListener('input', () => (err.textContent = ''))
    const actions = el('div', 'actions-classe')
    const depart = Object.hasOwn(famille.catalogue, l.id) ? famille.catalogue[l.id] : undefined
    if (depart) {
      const reset = el('button', 'discret', t('listeMotsDepart'))
      reset.type = 'button'
      reset.addEventListener('click', () => changerMots(l.id, [...depart], `#${p.id} input`))
      actions.append(reset)
    }
    const fermer = el('button', '', t('fermer'))
    fermer.type = 'button'
    fermer.addEventListener('click', () => {
      ouverte = null
      focus = `[data-element="${l.id}"] .nom-classe`
      afficher(liste)
    })
    actions.append(fermer)
    p.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') fermer.click()
    })
    p.append(titre, aide, puces, form, err, actions)
    return p
  }

  function afficher(nouveaux: readonly ElementClasse[]): void {
    // Redessin venu de l'enregistrement (14/12/2026) : sans cela, le champ où l'on écrit
    // est remplacé et le focus tombe sur la page.
    const actif = document.activeElement
    if (!focus && actif instanceof HTMLElement && actif.id && racine.contains(actif)) focus = `#${CSS.escape(actif.id)}`
    liste = propres(nouveaux)
    if (ouverte && !liste.some((l) => l.id === ouverte)) ouverte = null
    ol.replaceChildren()
    if (!liste.length) ol.append(el('li', 'vide', t(`${genre}Vide`)))
    liste.forEach((l, i) => {
      const li = el('li', 'element-classe')
      li.dataset.element = l.id
      const ligne = el('div', 'ligne-classee')
      const rang = el('span', 'rang', String(i + 1))
      rang.setAttribute('aria-hidden', 'true')
      const nomB = el('button', 'nom-classe')
      nomB.type = 'button'
      nomB.id = `${prefixe}-element-${l.id}`
      nomB.setAttribute('aria-expanded', String(ouverte === l.id))
      nomB.setAttribute('aria-controls', `${prefixe}-mots-${l.id}`)
      nomB.setAttribute('aria-label', t('listeRangNom', String(i + 1), nomDe(l)))
      const titre = el('strong', '', nomDe(l))
      const mots = el('small', '', l.mots.length ? l.mots.join(' · ') : t('listeAucunMot'))
      nomB.append(titre, mots)
      nomB.addEventListener('click', () => {
        ouverte = ouverte === l.id ? null : l.id
        focus = ouverte ? `#${prefixe}-mots-${l.id} input` : `[data-element="${l.id}"] .nom-classe`
        afficher(liste)
      })
      const pts = c.points(i)
      const points = el('span', 'points-classe', `+${pts}`)
      points.title = t('listePoints', String(pts))
      const haut = boutonIcone('haut', t('listeMonter', nomDe(l)), () => deplacer(i, -1))
      const bas = boutonIcone('bas', t('listeDescendre', nomDe(l)), () => deplacer(i, 1))
      haut.disabled = i === 0
      bas.disabled = i === liste.length - 1
      const retirer = boutonIcone('fermer', t('retirer', nomDe(l)), () => envoyer(liste.filter((x) => x.id !== l.id), `#${choix.id}`))
      ligne.append(rang, nomB, points, haut, bas, retirer)
      li.append(ligne)
      if (ouverte === l.id) li.append(panneau(l))
      ol.append(li)
    })
    // Choix proposés : éléments pas encore pris, par nom, puis « Autre ».
    const prises = new Set(liste.map((l) => l.id))
    const options = ids.filter((id) => !prises.has(id))
      .map((id) => ({ id, nom: nomDe({ id, mots: [] }) }))
      .sort((a, b) => a.nom.localeCompare(b.nom))
    choix.replaceChildren(new Option(t(`${genre}Ajouter`), ''), ...options.map((o) => new Option(o.nom, o.id)), new Option(t(`${genre}Autre`), 'autre'))
    const plein = liste.length >= famille.max
    ajout.hidden = plein
    // Liste pleine : un état, pas une erreur ; dit en texte d'aide, sans rouge.
    erreur.className = plein ? 'aide' : 'erreur'
    if (plein) erreur.textContent = t(`${genre}Max`, String(famille.max))
    else if (erreur.textContent === t(`${genre}Max`, String(famille.max))) erreur.textContent = ''
    nom.hidden = choix.value !== 'autre'
    if (focus) {
      const cible = racine.querySelector<HTMLElement>(focus)
      ;(cible && !cible.closest('[hidden]') ? cible : ol.querySelector<HTMLElement>('button'))?.focus()
      focus = null
    }
  }

  choix.addEventListener('change', () => {
    erreur.textContent = ''
    nom.hidden = choix.value !== 'autre'
    if (!nom.hidden) nom.focus()
  })
  nom.addEventListener('input', () => (erreur.textContent = ''))
  bouton.addEventListener('click', () => {
    if (!choix.value) return void (erreur.textContent = t(`${genre}Choisir`))
    let nouvelle: ElementClasse | null
    if (choix.value === 'autre') {
      const n = nom.value.trim()
      if (!n) {
        erreur.textContent = t(`${genre}AutreNomVide`)
        return nom.focus()
      }
      const id = idAutreLibre(liste)
      nouvelle = id ? { id, nom: n, mots: [] } : null
    } else {
      nouvelle = duCatalogue(choix.value, famille)
    }
    if (!nouvelle) return
    nom.value = ''
    // Élément « autre » : sans mot il ne sert à rien, ses mots s'ouvrent aussitôt.
    ouverte = nouvelle.mots.length ? null : nouvelle.id
    envoyer([...liste, nouvelle], ouverte ? `#${prefixe}-mots-${nouvelle.id} input` : `[data-element="${nouvelle.id}"] .nom-classe`)
  })
  ordreDepart.id = `${prefixe}-depart`
  ordreDepart.addEventListener('click', () => {
    if (!c.depart) return
    ouverte = null
    envoyer(c.depart(), `#${ordreDepart.id}`)
  })

  return { afficher }
}
