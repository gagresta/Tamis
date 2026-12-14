// @vitest-environment happy-dom
// @vitest-environment-options {"url": "https://exemple-video.com/film/42"}
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/*
 * Script de page dans un faux navigateur (14/12/2026) : il ne doit rien coûter hors des
 * sites activés et toujours finir par analyser une page qui bouge sans cesse.
 */
type Ecouteur = (changes: Record<string, unknown>, zone: string) => void
let stockage: Record<string, unknown>
let ecouteurs: Ecouteur[]
const LIGNES = ['Film.1080p.HDLight.x265 3.85 Go', 'Film.1080p.WEB.x264 4.52 Go', 'Film.CAM 1.2 Go', 'Film.1080p.BluRay 9.6 Go']

async function changer(v: Record<string, unknown>): Promise<void> {
  Object.assign(stockage, v)
  for (const f of ecouteurs) f(Object.fromEntries(Object.keys(v).map((k) => [k, {}])), 'sync')
  await vi.advanceTimersByTimeAsync(50)
}

beforeEach(async () => {
  vi.useFakeTimers()
  vi.resetModules()
  stockage = { sites: ['exemple-video.com'] }
  ecouteurs = []
  vi.stubGlobal('chrome', {
    storage: { sync: { get: async () => ({ ...stockage }) }, onChanged: { addListener: (f: Ecouteur) => ecouteurs.push(f) } },
    runtime: { onMessage: { addListener: () => undefined } },
    i18n: { getMessage: (k: string) => k, getUILanguage: () => 'fr' },
  })
  // Corps neuf à chaque test : les scripts des tests précédents surveillent l'ancien.
  const corps = document.createElement('body')
  document.documentElement.replaceChild(corps, document.body)
  document.body.innerHTML = `<ul>${LIGNES.map((l) => `<li>${l}</li>`).join('')}</ul><span id="horloge"></span>`
  delete (window as { tamisCharge?: boolean }).tamisCharge
  await import('../src/content')
  await vi.advanceTimersByTimeAsync(50)
})
afterEach(async () => {
  // Les minuteries du script de ce test passent ici, pas pendant le test suivant.
  await vi.runOnlyPendingTimersAsync()
  vi.useRealTimers()
  // Un espion resté en place compterait les appels du test suivant.
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('script de page', () => {
  it('marque les lignes sur un site activé', () => {
    expect(document.querySelectorAll('.tamis-meilleur')).toHaveLength(1)
    expect(document.querySelectorAll('.tamis-ecarte')).toHaveLength(1)
  })
  it('page qui bouge sans cesse : l’analyse passe quand même (au plus toutes les 300 ms)', async () => {
    // Chaque passage se termine en reprenant la surveillance.
    const espion = vi.spyOn(MutationObserver.prototype, 'observe')
    const horloge = document.getElementById('horloge')!
    for (let k = 0; k < 20; k++) {
      horloge.textContent = String(k)
      await vi.advanceTimersByTimeAsync(100)
    }
    // 2 s de changements toutes les 100 ms : quelques passages, jamais zéro, jamais vingt.
    expect(espion.mock.calls.length).toBeGreaterThan(2)
    expect(espion.mock.calls.length).toBeLessThan(10)
  })
  it('site désactivé : tout s’efface et plus rien ne tourne', async () => {
    await changer({ sites: [] })
    expect(document.querySelectorAll('[class*="tamis-"]')).toHaveLength(0)
    const espion = vi.spyOn(MutationObserver.prototype, 'observe')
    const lecture = vi.spyOn(document, 'createTreeWalker')
    const horloge = document.getElementById('horloge')!
    for (let k = 0; k < 10; k++) {
      horloge.textContent = String(k)
      await vi.advanceTimersByTimeAsync(100)
    }
    await vi.advanceTimersByTimeAsync(1000)
    expect(espion).not.toHaveBeenCalled()
    expect(lecture).not.toHaveBeenCalled()
  })
  it('pause : même chose, puis tout revient à la reprise', async () => {
    await changer({ pause: true })
    expect(document.querySelectorAll('.tamis-meilleur')).toHaveLength(0)
    await changer({ pause: false })
    expect(document.querySelectorAll('.tamis-meilleur')).toHaveLength(1)
  })
})
