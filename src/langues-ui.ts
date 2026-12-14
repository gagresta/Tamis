import { CATALOGUE, IDS_CATALOGUE, LIMITES_LANGUES, POINTS_RANG, idAutreLibre, langueDuCatalogue, languesPropres, type LangueChoisie } from './core/langues'
import { normaliser } from './core/texte'
import { t } from './i18n'
import { icone } from './icones'

/** Nom affiché d'une langue : traduit pour le catalogue, tel que saisi pour « Autre ». */
export function nomLangue(l: LangueChoisie): string {
  return l.nom ?? t(`langue_${l.id.replace(/-/g, '_')}`)
}

export interface EditeurLangues {
  afficher(langues: readonly LangueChoisie[]): void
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
 * Éditeur de langues (14/12/2026), commun aux réglages et à l'assistant : langues classées
 * (trois au plus, flèches pour l'ordre), un clic sur une langue ouvre ses mots, comme les
 * exceptions d'un mot qui écarte. `changer` enregistre ; l'éditeur se redessine ensuite.
 */
export function editeurLangues(racine: HTMLElement, prefixe: string, changer: (l: LangueChoisie[]) => unknown): EditeurLangues {
  let langues: LangueChoisie[] = []
  let ouverte: string | null = null
  /** Élément à refocaliser après le prochain dessin (sélecteur dans la racine). */
  let focus: string | null = null

  const liste = el('ol', 'langues')
  const ajout = el('div', 'ajout-langue')
  const choix = el('select')
  choix.id = `${prefixe}-ajout-langue`
  const libelleChoix = el('label', 'sr', t('languesAjouter'))
  libelleChoix.htmlFor = choix.id
  const nom = el('input')
  nom.type = 'text'
  nom.id = `${prefixe}-nom-langue`
  nom.maxLength = LIMITES_LANGUES.nomLongueur
  nom.placeholder = t('langueAutreNom')
  nom.setAttribute('aria-label', t('langueAutreNom'))
  nom.autocomplete = 'off'
  const bouton = el('button', '', t('ajouter'))
  bouton.type = 'button'
  const erreur = el('p', 'erreur')
  erreur.id = `${prefixe}-erreur-langue`
  erreur.setAttribute('role', 'alert')
  nom.setAttribute('aria-describedby', erreur.id)
  ajout.append(libelleChoix, choix, nom, bouton)
  racine.replaceChildren(liste, ajout, erreur)

  function envoyer(nouvelles: LangueChoisie[], cible: string | null): void {
    langues = languesPropres(nouvelles)
    focus = cible
    afficher(langues)
    void changer(langues)
  }

  function deplacer(i: number, sens: -1 | 1): void {
    const copie = [...langues]
    const [l] = copie.splice(i, 1)
    copie.splice(i + sens, 0, l!)
    envoyer(copie, `[data-langue="${l!.id}"] .nom-langue`)
  }

  function changerMots(id: string, mots: string[], cible: string): void {
    envoyer(langues.map((l) => (l.id === id ? { ...l, mots } : l)), cible)
  }

  function panneau(l: LangueChoisie): HTMLElement {
    const p = el('div', 'exceptions')
    p.id = `${prefixe}-mots-${l.id}`
    p.setAttribute('role', 'group')
    const titre = el('p', 'exceptions-titre', t('langueMotsTitre', nomLangue(l)))
    titre.id = `${p.id}-titre`
    p.setAttribute('aria-labelledby', titre.id)
    const aide = el('p', 'aide', t('langueMotsAide'))
    const puces = el('ul', 'puces')
    if (!l.mots.length) puces.append(el('li', 'vide', t('langueAucunMot')))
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
    champ.maxLength = LIMITES_LANGUES.motLongueur
    champ.placeholder = t('langueMotExemple')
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
      if (mot.length > LIMITES_LANGUES.motLongueur) return void (err.textContent = t('motInvalide', String(LIMITES_LANGUES.motLongueur)))
      if (l.mots.some((m) => normaliser(m) === normaliser(mot))) return void (err.textContent = t('motDejaPresent'))
      if (l.mots.length >= LIMITES_LANGUES.mots) return void (err.textContent = t('limiteMots', String(LIMITES_LANGUES.mots)))
      changerMots(l.id, [...l.mots, mot], `#${p.id} input`)
    })
    champ.addEventListener('input', () => (err.textContent = ''))
    const actions = el('div', 'actions-langue')
    const depart = CATALOGUE[l.id]
    if (depart) {
      const reset = el('button', 'discret', t('langueMotsDepart'))
      reset.type = 'button'
      reset.addEventListener('click', () => changerMots(l.id, [...depart], `#${p.id} input`))
      actions.append(reset)
    }
    const fermer = el('button', '', t('fermer'))
    fermer.type = 'button'
    fermer.addEventListener('click', () => {
      ouverte = null
      focus = `[data-langue="${l.id}"] .nom-langue`
      afficher(langues)
    })
    actions.append(fermer)
    p.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') fermer.click()
    })
    p.append(titre, aide, puces, form, err, actions)
    return p
  }

  function afficher(nouvelles: readonly LangueChoisie[]): void {
    // Redessin venu de l'enregistrement (14/12/2026) : sans cela, le champ où l'on écrit
    // est remplacé et le focus tombe sur la page.
    const actif = document.activeElement
    if (!focus && actif instanceof HTMLElement && actif.id && racine.contains(actif)) focus = `#${CSS.escape(actif.id)}`
    langues = languesPropres(nouvelles)
    if (ouverte && !langues.some((l) => l.id === ouverte)) ouverte = null
    liste.replaceChildren()
    if (!langues.length) liste.append(el('li', 'vide', t('languesVide')))
    langues.forEach((l, i) => {
      const li = el('li', 'langue')
      li.dataset.langue = l.id
      const ligne = el('div', 'ligne-langue')
      const rang = el('span', 'rang', String(i + 1))
      rang.setAttribute('aria-hidden', 'true')
      const nomB = el('button', 'nom-langue')
      nomB.type = 'button'
      nomB.id = `${prefixe}-langue-${l.id}`
      nomB.setAttribute('aria-expanded', String(ouverte === l.id))
      nomB.setAttribute('aria-controls', `${prefixe}-mots-${l.id}`)
      nomB.setAttribute('aria-label', t('langueRangNom', String(i + 1), nomLangue(l)))
      const titre = el('strong', '', nomLangue(l))
      const mots = el('small', '', l.mots.length ? l.mots.join(' · ') : t('langueAucunMot'))
      nomB.append(titre, mots)
      nomB.addEventListener('click', () => {
        ouverte = ouverte === l.id ? null : l.id
        focus = ouverte ? `#${prefixe}-mots-${l.id} input` : `[data-langue="${l.id}"] .nom-langue`
        afficher(langues)
      })
      const points = el('span', 'points-langue', `+${POINTS_RANG[i] ?? 0}`)
      points.title = t('languePoints', String(POINTS_RANG[i] ?? 0))
      const haut = boutonIcone('haut', t('langueMonter', nomLangue(l)), () => deplacer(i, -1))
      const bas = boutonIcone('bas', t('langueDescendre', nomLangue(l)), () => deplacer(i, 1))
      haut.disabled = i === 0
      bas.disabled = i === langues.length - 1
      const retirer = boutonIcone('fermer', t('retirer', nomLangue(l)), () => envoyer(langues.filter((x) => x.id !== l.id), `#${choix.id}`))
      ligne.append(rang, nomB, points, haut, bas, retirer)
      li.append(ligne)
      if (ouverte === l.id) li.append(panneau(l))
      liste.append(li)
    })
    // Choix proposés : langues pas encore prises, par nom, puis « Autre ».
    const prises = new Set(langues.map((l) => l.id))
    const options = IDS_CATALOGUE.filter((id) => !prises.has(id))
      .map((id) => ({ id, nom: nomLangue({ id, mots: [] }) }))
      .sort((a, b) => a.nom.localeCompare(b.nom))
    choix.replaceChildren(new Option(t('languesAjouter'), ''), ...options.map((o) => new Option(o.nom, o.id)), new Option(t('langueAutre'), 'autre'))
    const plein = langues.length >= LIMITES_LANGUES.langues
    ajout.hidden = plein
    // Liste pleine : un état, pas une erreur ; dit en texte d'aide, sans rouge.
    erreur.className = plein ? 'aide' : 'erreur'
    if (plein) erreur.textContent = t('languesMax', String(LIMITES_LANGUES.langues))
    else if (erreur.textContent === t('languesMax', String(LIMITES_LANGUES.langues))) erreur.textContent = ''
    nom.hidden = choix.value !== 'autre'
    if (focus) {
      const cible = racine.querySelector<HTMLElement>(focus)
      ;(cible && !cible.closest('[hidden]') ? cible : liste.querySelector<HTMLElement>('button'))?.focus()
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
    if (!choix.value) return void (erreur.textContent = t('languesChoisir'))
    let nouvelle: LangueChoisie | null
    if (choix.value === 'autre') {
      const n = nom.value.trim()
      if (!n) {
        erreur.textContent = t('langueAutreNomVide')
        return nom.focus()
      }
      const id = idAutreLibre(langues)
      nouvelle = id ? { id, nom: n, mots: [] } : null
    } else {
      nouvelle = langueDuCatalogue(choix.value)
    }
    if (!nouvelle) return
    nom.value = ''
    // Langue « autre » : sans mot elle ne sert à rien, ses mots s'ouvrent aussitôt.
    ouverte = nouvelle.mots.length ? null : nouvelle.id
    envoyer([...langues, nouvelle], ouverte ? `#${prefixe}-mots-${nouvelle.id} input` : `[data-langue="${nouvelle.id}"] .nom-langue`)
  })

  return { afficher }
}
