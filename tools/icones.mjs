// Dessine les icônes PNG de l'extension sans dépendance (14/12/2026) : Chrome refuse le SVG
// dans le manifeste. Proposition C choisie le 14/12/2026, « la liste classée » : sur un carré
// orange, la meilleure ligne en vert en tête, une ligne retenue en blanc, une ligne écartée
// atténuée, comme Tamis l'affiche sur la page. Lancer : node tools/icones.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const ORANGE = [194, 65, 12], BLANC = [255, 255, 255], VERT = [34, 197, 94]
// Ligne écartée : blanc à 45 % sur l'orange.
const ATTENUE = ORANGE.map((c, i) => Math.round(c + (BLANC[i] - c) * 0.45))
const SUR = 4 // suréchantillonnage pour adoucir les bords

function dedans(x, y, x0, y0, x1, y1, r) {
  const cx = Math.min(Math.max(x, x0 + r), x1 - r)
  const cy = Math.min(Math.max(y, y0 + r), y1 - r)
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}

function couleur(x, y) {
  // Coordonnées sur une grille de 100.
  if (!dedans(x, y, 0, 0, 100, 100, 22)) return null
  const barres = [[22, VERT], [44, BLANC], [66, ATTENUE]]
  for (const [y0, c] of barres) if (dedans(x, y, 19, y0, 81, y0 + 13, 6.5)) return c
  return ORANGE
}

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c })
const crc = (b) => { let c = -1; for (const o of b) c = CRC[(c ^ o) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 }
function bloc(type, donnees) {
  const t = Buffer.from(type), l = Buffer.alloc(4), c = Buffer.alloc(4)
  l.writeUInt32BE(donnees.length)
  c.writeUInt32BE(crc(Buffer.concat([t, donnees])))
  return Buffer.concat([l, t, donnees, c])
}

function png(taille) {
  const brut = Buffer.alloc(taille * (taille * 4 + 1))
  for (let y = 0; y < taille; y++) {
    brut[y * (taille * 4 + 1)] = 0
    for (let x = 0; x < taille; x++) {
      let r = 0, g = 0, b = 0, a = 0
      for (let sy = 0; sy < SUR; sy++) for (let sx = 0; sx < SUR; sx++) {
        const c = couleur(((x + (sx + .5) / SUR) / taille) * 100, ((y + (sy + .5) / SUR) / taille) * 100)
        if (c) { r += c[0]; g += c[1]; b += c[2]; a++ }
      }
      const i = y * (taille * 4 + 1) + 1 + x * 4
      if (a) { brut[i] = r / a; brut[i + 1] = g / a; brut[i + 2] = b / a }
      brut[i + 3] = Math.round((a / (SUR * SUR)) * 255)
    }
  }
  const entete = Buffer.alloc(13)
  entete.writeUInt32BE(taille, 0); entete.writeUInt32BE(taille, 4); entete[8] = 8; entete[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', entete), bloc('IDAT', deflateSync(brut)), bloc('IEND', Buffer.alloc(0))])
}

mkdirSync(new URL('../static/icons/', import.meta.url), { recursive: true })
for (const t of [16, 32, 48, 128]) writeFileSync(new URL(`../static/icons/icone-${t}.png`, import.meta.url), png(t))
console.log('icônes écrites')
