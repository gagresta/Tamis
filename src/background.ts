import { motifsSites } from './core/reglages'
import type { Liste } from './core/mots'
import type { MessagePage } from './content'
import { t } from './i18n'
import { afficherPastille, verifierVersion } from './maj'
import { lireReglages, surChangement } from './stockage'

const ID_SCRIPT = 'tamis'
const MENU: Record<string, Liste> = { 'tamis-bloques': 'bloques', 'tamis-preferes': 'preferes' }

/** Sites dont l'utilisateur a accordé l'accès (il peut l'avoir retiré dans le navigateur). */
async function sitesAccordes(sites: string[]): Promise<string[]> {
  const ok = await Promise.all(sites.map((s) => chrome.permissions.contains({ origins: motifsSites([s]) })))
  return sites.filter((_, i) => ok[i])
}

async function synchroniser(): Promise<void> {
  const motifs = motifsSites(await sitesAccordes((await lireReglages()).sites))
  const deja = await chrome.scripting.getRegisteredContentScripts({ ids: [ID_SCRIPT] })
  if (deja.length) await chrome.scripting.unregisterContentScripts({ ids: [ID_SCRIPT] })
  await chrome.contextMenus.removeAll()
  if (!motifs.length) return
  await chrome.scripting.registerContentScripts([
    { id: ID_SCRIPT, matches: motifs, js: ['content.js'], css: ['content.css'], runAt: 'document_idle', persistAcrossSessions: true },
  ])
  // Menus du clic droit seulement sur les sites activés.
  chrome.contextMenus.create({ id: 'tamis', title: t('nom'), contexts: ['selection'], documentUrlPatterns: motifs })
  for (const [id, liste] of Object.entries(MENU)) {
    chrome.contextMenus.create({ id, parentId: 'tamis', title: t(`menu_${liste}`), contexts: ['selection'], documentUrlPatterns: motifs })
  }
}

// Une synchronisation à la fois : deux changements rapprochés ne doivent pas se croiser.
let file = Promise.resolve()
function planifier(): void {
  file = file.then(synchroniser).catch((e: unknown) => console.error('[Tamis]', e))
}

chrome.runtime.onInstalled.addListener((details) => {
  planifier()
  void verifierVersion()
  // Première installation : l'assistant s'ouvre pour régler Tamis selon l'équipement.
  if (details.reason === 'install') void chrome.tabs.create({ url: chrome.runtime.getURL('options.html#assistant') })
})
chrome.runtime.onStartup.addListener(() => {
  planifier()
  void verifierVersion()
})
chrome.permissions.onAdded.addListener(planifier)
chrome.permissions.onRemoved.addListener(planifier)
surChangement((cles) => {
  if (cles.includes('sites')) planifier()
  if (cles.includes('avisVersion')) void verifierVersion(true).catch(() => afficherPastille())
})

chrome.contextMenus.onClicked.addListener((info, onglet) => {
  const liste = MENU[String(info.menuItemId)]
  if (!liste || !onglet?.id || !info.selectionText) return
  const message: MessagePage = { type: 'tamis:choisir', liste, texte: info.selectionText }
  chrome.tabs.sendMessage(onglet.id, message).catch(() => undefined)
})
