import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const lire = (p: string) => readFileSync(p, 'utf8')

describe('pages de l’extension', () => {
  it('l’attribut hidden masque vraiment (défaut du 14/12/2026 : boutons Activer et Désactiver visibles ensemble)', () => {
    expect(lire('static/ui.css')).toMatch(/\[hidden\]\s*\{\s*display:\s*none\s*!important/)
  })

  it.each([
    ['src/popup.ts', 'static/popup.html'],
    ['src/options.ts', 'static/options.html'],
  ])('chaque élément cherché par %s existe dans la page', (script, page) => {
    const html = lire(page)
    const ids = [...lire(script).matchAll(/\$(?:<[^>]+>)?\('([a-z-]+)'\)/g)].map((m) => m[1]!)
    expect(ids.length).toBeGreaterThan(3)
    const manquants = ids.filter((id) => !html.includes(`id="${id}"`))
    expect(manquants).toEqual([])
  })

  it('options : un champ d’ajout et une zone d’erreur pour chaque liste', () => {
    const html = lire('static/options.html')
    for (const l of ['sites', 'bloques', 'preferes', 'separateurs']) {
      expect(html).toContain(`id="${l}"`)
      expect(html).toContain(`id="ajout-${l}"`)
      expect(html).toContain(`id="erreur-${l}"`)
      expect(html).toContain(`data-liste="${l}"`)
    }
  })
})

describe('styles : défauts déjà vus', () => {
  const css = ['static/ui.css', 'static/options.css', 'static/popup.css'].map((f) => readFileSync(f, 'utf8')).join('\n')
  it('a trouvé les feuilles de style', () => {
    expect(css.length).toBeGreaterThan(1000)
  })
  it('la barre d’onglets ne défile pas (ascenseur vu le 14/12/2026)', () => {
    const regle = /\n\.onglets \{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(regle).toContain('display: flex')
    expect(regle).not.toMatch(/overflow/)
  })
  it('aucun texte sous 15 px, sauf les pastilles à 13 px (aide jugée trop petite le 14/12/2026)', () => {
    const tailles = [...css.matchAll(/font-size: \.(\d+)rem/g)].map((m) => Number(`0.${m[1]}`))
    expect(tailles.length).toBeGreaterThan(0)
    for (const t of tailles) expect([0.9375, 0.8125]).toContain(t)
  })
})

describe('marquage des choix sur la page (14/12/2026)', () => {
  const css = lire('static/content.css')
  const ts = lire('src/content.ts')
  it('chaque choix encadre toute sa ligne : on ne se trompe pas de bouton dans un grand tableau', () => {
    for (const c of ['tamis-meilleur', 'tamis-leger', 'tamis-image']) {
      expect(css).toMatch(new RegExp(`\\.${c}[^{]*\\{[^}]*outline: \\d+px solid`))
      expect(ts).toContain(`'${c}'`)
    }
  })
})
