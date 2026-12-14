import { ajouterMots, classer, decouper, type EtatMot, type Liste } from './core/mots'
import { icone } from './icones'
import { LIMITES, type Reglages } from './core/reglages'
import { t } from './i18n'
import { ecrireReglages, lireReglages } from './stockage'

const STYLE = `
:host { all: initial; }
dialog { box-sizing: border-box; width: min(28rem, calc(100vw - 2rem)); max-height: calc(100vh - 2rem); padding: 0;
  border: 1px solid var(--bord); border-radius: 14px; background: var(--fond); color: var(--texte);
  font: 15px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; box-shadow: 0 12px 40px rgb(0 0 0 / .3);
  --fond: #ffffff; --texte: #1c1917; --doux: #57534e; --bord: #d6d3d1; --survol: #f5f5f4; --marque: #c2410c; --marque-survol: #9a3412;
  --alerte: #b45309; --focus: #2563eb; }
@media (prefers-color-scheme: dark) { dialog { --fond: #1c1917; --texte: #f5f5f4; --doux: #a8a29e; --bord: #44403c; --survol: #292524;
  --marque: #c2410c; --marque-survol: #9a3412; --alerte: #fbbf24; --focus: #60a5fa; } }
dialog::backdrop { background: rgb(0 0 0 / .45); }
form { display: flex; flex-direction: column; max-height: inherit; }
header { padding: 1rem 1.25rem .25rem; }
h2 { margin: 0; font-size: 1.1rem; font-weight: 650; }
p { margin: .25rem 0 0; color: var(--doux); font-size: .9rem; }
ul { list-style: none; margin: 0; padding: .5rem .75rem; overflow: auto; }
li label, li .fixe { display: flex; align-items: center; gap: .75rem; min-height: 44px; padding: 0 .5rem; border-radius: 8px; }
li label { cursor: pointer; }
li label:hover { background: var(--survol); }
input { width: 1.15rem; height: 1.15rem; margin: 0; accent-color: var(--marque); flex: none; }
.mot { font-family: ui-monospace, "Cascadia Mono", Consolas, monospace; font-weight: 600; overflow-wrap: anywhere; }
.etat { margin-left: auto; font-size: .82rem; color: var(--doux); text-align: right; }
.etat.alerte { color: var(--alerte); }
.fixe { color: var(--doux); }
.fixe .case { width: 1.15rem; display: inline-flex; justify-content: center; flex: none; color: var(--vert); }
footer { display: flex; justify-content: flex-end; gap: .5rem; padding: .75rem 1.25rem 1rem; border-top: 1px solid var(--bord); }
button { min-height: 44px; padding: 0 1.1rem; border-radius: 999px; font: inherit; font-weight: 600; cursor: pointer;
  border: 1px solid var(--bord); background: transparent; color: var(--texte); }
button:hover { background: var(--survol); }
button.principal { background: var(--marque); border-color: var(--marque); color: #fff; }
button.principal:hover { background: var(--marque-survol); border-color: var(--marque-survol); }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.vide { padding: 1rem 1.25rem; color: var(--doux); }
.message { min-height: 1.4em; margin: 0 1.25rem; font-size: .88rem; color: var(--alerte); }
`

const COCHE_D_OFFICE: Record<EtatMot, boolean> = { nouveau: true, autreListe: true, partout: false, present: false }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...enfants: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(tag), props)
  e.append(...enfants)
  return e
}

/** Fenêtre « Écarter les lignes avec ces mots » / « Ajouter en mots bonus ». Tout texte de la page passe par textContent. */
export function ouvrirConfirmation(liste: Liste, selection: string, r: Reglages, lignes: string[]): void {
  document.getElementById('tamis-confirmation')?.remove()
  const hoteEl = el('div', { id: 'tamis-confirmation' })
  const ombre = hoteEl.attachShadow({ mode: 'closed' })
  // Feuille construite (14/12/2026) : une balise <style> pourrait être bloquée par la politique de sécurité du site.
  const feuille = new CSSStyleSheet()
  feuille.replaceSync(STYLE)
  ombre.adoptedStyleSheets = [feuille]

  const mots = classer(decouper(selection, r.separateurs), r, liste, lignes)
  const titreId = 'tamis-titre'
  const dialogue = el('dialog')
  dialogue.setAttribute('aria-labelledby', titreId)
  const form = el('form', { method: 'dialog' })
  const message = el('p', { className: 'message' })
  message.setAttribute('role', 'status')
  form.append(
    el('header', {}, el('h2', { id: titreId, textContent: t(`confTitre_${liste}`) }), el('p', { textContent: t(`confAide_${liste}`) })),
  )

  const cases: { mot: string; input: HTMLInputElement }[] = []
  if (!mots.length) {
    form.append(el('p', { className: 'vide', textContent: t('confAucunMot') }))
  } else {
    const ul = el('ul')
    for (const { mot, etat } of mots) {
      const etiquette = el('span', { className: `etat${etat === 'partout' ? ' alerte' : ''}`, textContent: etat === 'nouveau' ? '' : t(`confEtat_${etat}_${liste}`) })
      if (etat === 'present') {
        ul.append(el('li', {}, el('span', { className: 'fixe' }, el('span', { className: 'case' }, icone('coche')), el('span', { className: 'mot', textContent: mot }), etiquette)))
        continue
      }
      const input = el('input', { type: 'checkbox', checked: COCHE_D_OFFICE[etat] })
      cases.push({ mot, input })
      ul.append(el('li', {}, el('label', {}, input, el('span', { className: 'mot', textContent: mot }), etiquette)))
    }
    form.append(ul)
  }

  const annuler = el('button', { type: 'button', textContent: t('annuler') })
  const valider = el('button', { type: 'submit', className: 'principal', textContent: t('ajouter') })
  form.append(message, el('footer', {}, annuler, ...(cases.length ? [valider] : [])))
  dialogue.append(form)
  ombre.append(dialogue)
  document.documentElement.append(hoteEl)

  const fermer = () => {
    dialogue.close()
    hoteEl.remove()
  }
  annuler.addEventListener('click', fermer)
  dialogue.addEventListener('close', () => hoteEl.remove())
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const choisis = cases.filter((c) => c.input.checked).map((c) => c.mot)
    if (!choisis.length) {
      message.textContent = t('confRienCoche')
      return
    }
    // Relire juste avant d'écrire : la page de réglages a pu changer entre-temps.
    lireReglages()
      .then(async (actuels) => {
        const { reglages, ajoutes } = ajouterMots(actuels, liste, choisis)
        if (!ajoutes.length) {
          message.textContent = t('limiteMots', String(LIMITES.mots))
          return
        }
        await ecrireReglages(reglages)
        fermer()
      })
      .catch(() => {
        message.textContent = t('erreurEnregistrement')
      })
  })
  dialogue.showModal()
  ;(cases[0]?.input ?? annuler).focus()
}
