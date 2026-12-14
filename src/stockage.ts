import { CLES, CLES_OBSOLETES, nettoyer, type Reglages } from './core/reglages'

export async function lireReglages(): Promise<Reglages> {
  return nettoyer(await chrome.storage.sync.get([...CLES, ...CLES_OBSOLETES]))
}

/** Écrit des réglages toujours nettoyés : rien d'invalide n'entre dans le stockage. */
export async function ecrireReglages(r: Reglages): Promise<Reglages> {
  const propres = nettoyer(r)
  await chrome.storage.sync.set(propres)
  // Une ancienne clé convertie à la lecture (formats en dur des versions 0.1 à 0.3) part au
  // premier enregistrement, sinon elle serait reconvertie et rajouterait des mots retirés.
  await chrome.storage.sync.remove([...CLES_OBSOLETES])
  return propres
}

export function surChangement(f: (cles: string[]) => void): void {
  chrome.storage.onChanged.addListener((changes, zone) => {
    if (zone === 'sync') f(Object.keys(changes))
  })
}
