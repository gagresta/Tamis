/**
 * Icônes dessinées (14/12/2026) : un trait de 1,75 sur une grille de 16, pour remplacer les
 * caractères × ★ ✓, dont le dessin change d'une police à l'autre. Décoratives : le texte ou
 * l'aria-label du bouton porte le sens. Construites élément par élément, sans innerHTML,
 * que certains sites bloquent (Trusted Types).
 */
const TRACES: Record<'fermer' | 'coche' | 'etoile' | 'leger' | 'image', { d: string; plein?: boolean }> = {
  fermer: { d: 'M4 4l8 8M12 4l-8 8' },
  coche: { d: 'M3.5 8.5l3 3 6-7' },
  leger: { d: 'M8 2.5v10M3.5 8l4.5 4.5L12.5 8' },
  image: { d: 'M8 1.8l5.6 6.2L8 14.2 2.4 8z', plein: true },
  etoile: { d: 'M8 1.8l1.8 3.9 4.2.5-3.1 2.9.8 4.2L8 11.2l-3.7 2.1.8-4.2L2 6.2l4.2-.5z', plein: true },
}
export type NomIcone = keyof typeof TRACES

const SVG = 'http://www.w3.org/2000/svg'

export function icone(nom: NomIcone, taille = 16): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg')
  const attributs: Record<string, string> = {
    viewBox: '0 0 16 16', width: String(taille), height: String(taille), fill: 'none', stroke: 'currentColor',
    'stroke-width': '1.75', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false',
  }
  for (const [k, v] of Object.entries(attributs)) svg.setAttribute(k, v)
  const trace = TRACES[nom]
  const chemin = document.createElementNS(SVG, 'path')
  chemin.setAttribute('d', trace.d)
  if (trace.plein) chemin.setAttribute('fill', 'currentColor')
  svg.append(chemin)
  return svg
}
