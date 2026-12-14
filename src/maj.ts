import { ADRESSE_DERNIERE, doitVerifier, lireReponse, plusRecente, type Disponible } from './core/version'
import { t } from './i18n'
import { lireReglages } from './stockage'

// Partagé par le script de fond et la fenêtre (14/12/2026) : chacun peut déclencher la
// vérification, le plafond d'une par jour est tenu par la date gardée dans le stockage local.

const CLE_DATE = 'versionVerifiee'
const CLE_DISPO = 'versionDisponible'
const DELAI_MS = 8000

/** Version plus récente que celle installée, d'après la dernière vérification. */
export async function versionDisponible(): Promise<Disponible | null> {
  const lu = await chrome.storage.local.get(CLE_DISPO)
  const d = lu[CLE_DISPO] as Disponible | null | undefined
  return plusRecente(chrome.runtime.getManifest().version, d ?? null)
}

/** Pastille sur l'icône tant qu'une nouvelle version attend. */
export async function afficherPastille(): Promise<void> {
  const d = (await lireReglages()).avisVersion ? await versionDisponible() : null
  await chrome.action.setBadgeText({ text: d ? '↑' : '' })
  if (d) await chrome.action.setBadgeBackgroundColor({ color: '#c2410c' })
  await chrome.action.setTitle({ title: d ? t('versionDisponible', d.version) : t('nom') })
}

/** Demande à GitHub la dernière version publiée, au rythme choisi (sauf force). */
export async function verifierVersion(force = false): Promise<void> {
  const reglages = await lireReglages()
  if (!reglages.avisVersion) {
    await chrome.storage.local.remove([CLE_DISPO])
    await afficherPastille()
    return
  }
  const lu = await chrome.storage.local.get(CLE_DATE)
  const date = typeof lu[CLE_DATE] === 'number' ? (lu[CLE_DATE] as number) : null
  if (force || doitVerifier(date, Date.now(), reglages.frequenceVersion)) {
    try {
      // Aucun cookie ni identifiant : seule l'adresse IP est vue par GitHub, comme pour toute page.
      const rep = await fetch(ADRESSE_DERNIERE, {
        credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
        headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(DELAI_MS),
      })
      if (rep.ok) await chrome.storage.local.set({ [CLE_DISPO]: lireReponse(await rep.json()) })
    } catch {
      // Hors ligne ou GitHub indisponible : on réessaiera à la prochaine échéance, sans gêner l'utilisateur.
    }
    await chrome.storage.local.set({ [CLE_DATE]: Date.now() })
  }
  await afficherPastille()
}
