import { beforeEach, describe, expect, it, vi } from 'vitest'

// Faux navigateur minimal pour l'avis de nouvelle version (14/12/2026).
let local: Record<string, unknown>
let sync: Record<string, unknown>
let pastille: string
let installee: string
const fetchFaux = vi.fn()

function reponse(tag: string): unknown {
  return { tag_name: tag, assets: [{ browser_download_url: `https://github.com/gagresta/Tamis/releases/download/${tag}/Tamis-${tag.slice(1)}.zip` }] }
}

beforeEach(() => {
  vi.resetModules()
  local = {}
  sync = {}
  pastille = ''
  installee = '0.9.0'
  fetchFaux.mockReset()
  vi.stubGlobal('fetch', fetchFaux)
  vi.stubGlobal('chrome', {
    storage: {
      local: {
        get: async (k: string) => ({ [k]: local[k] }),
        set: async (v: Record<string, unknown>) => { Object.assign(local, v) },
        remove: async (ks: string[]) => { local = Object.fromEntries(Object.entries(local).filter(([k]) => !ks.includes(k))) },
      },
      sync: { get: async () => ({ ...sync }) },
    },
    runtime: { getManifest: () => ({ version: installee }) },
    i18n: { getMessage: (k: string, s: string[] = []) => `${k}:${s.join(',')}` },
    action: {
      setBadgeText: async ({ text }: { text: string }) => { pastille = text },
      setBadgeBackgroundColor: async () => undefined,
      setTitle: async () => undefined,
    },
  })
})

describe('verifierVersion', () => {
  it('annonce une version plus récente, puis ne redemande pas avant un jour', async () => {
    fetchFaux.mockResolvedValue({ ok: true, json: async () => reponse('v0.10.0') })
    const { verifierVersion, versionDisponible } = await import('../src/maj')
    await verifierVersion()
    expect(fetchFaux).toHaveBeenCalledTimes(1)
    expect(pastille).toBe('↑')
    expect((await versionDisponible())?.version).toBe('0.10.0')
    await verifierVersion()
    expect(fetchFaux).toHaveBeenCalledTimes(1)
  })

  it('rien à annoncer quand la version installée est la dernière', async () => {
    fetchFaux.mockResolvedValue({ ok: true, json: async () => reponse('v0.9.0') })
    const { verifierVersion } = await import('../src/maj')
    await verifierVersion()
    expect(pastille).toBe('')
  })

  it('la pastille disparaît une fois la nouvelle version installée', async () => {
    fetchFaux.mockResolvedValue({ ok: true, json: async () => reponse('v0.10.0') })
    const { verifierVersion, afficherPastille } = await import('../src/maj')
    await verifierVersion()
    installee = '0.10.0'
    await afficherPastille()
    expect(pastille).toBe('')
  })

  it('option coupée : aucune demande à GitHub', async () => {
    sync = { avisVersion: false }
    const { verifierVersion } = await import('../src/maj')
    await verifierVersion(true)
    expect(fetchFaux).not.toHaveBeenCalled()
    expect(pastille).toBe('')
  })

  it('hors ligne : pas d’erreur, nouvel essai le lendemain seulement', async () => {
    fetchFaux.mockRejectedValue(new TypeError('hors ligne'))
    const { verifierVersion } = await import('../src/maj')
    await expect(verifierVersion()).resolves.toBeUndefined()
    await verifierVersion()
    expect(fetchFaux).toHaveBeenCalledTimes(1)
    expect(pastille).toBe('')
  })

  it('réponse détournée : rien n’est annoncé', async () => {
    fetchFaux.mockResolvedValue({ ok: true, json: async () => ({ tag_name: 'v9.9.9', assets: [{ browser_download_url: 'https://evil.example/Tamis-9.9.9.zip' }] }) })
    const { verifierVersion } = await import('../src/maj')
    await verifierVersion()
    expect(pastille).toBe('')
  })
})

describe('fréquence de vérification (14/12/2026)', () => {
  it('chaque semaine par défaut : pas de nouvelle demande deux jours plus tard', async () => {
    fetchFaux.mockResolvedValue({ ok: true, json: async () => reponse('v0.9.0') })
    const { verifierVersion } = await import('../src/maj')
    await verifierVersion()
    local['versionVerifiee'] = Date.now() - 2 * 24 * 60 * 60 * 1000
    await verifierVersion()
    expect(fetchFaux).toHaveBeenCalledTimes(1)
  })
  it('chaque jour : nouvelle demande deux jours plus tard', async () => {
    sync = { frequenceVersion: 'jour' }
    fetchFaux.mockResolvedValue({ ok: true, json: async () => reponse('v0.9.0') })
    const { verifierVersion } = await import('../src/maj')
    await verifierVersion()
    local['versionVerifiee'] = Date.now() - 2 * 24 * 60 * 60 * 1000
    await verifierVersion()
    expect(fetchFaux).toHaveBeenCalledTimes(2)
  })
})
