// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { CLASSE_AJOUT, texteLigne, trouverLignes } from '../src/core/lignes'

const ligneGrille = (nom: string, taille: string) =>
  `<div class="ligne grid"><button role="checkbox"></button><div><span>Hébergeur</span></div><div><span>${nom}</span></div>` +
  `<div><a href="#">@auteur</a><span>il y a 2 jours</span></div><div class="t"><span>${taille}</span></div><div><button>Révéler</button></div></div>`

const ligneBloc = (nom: string, taille: string) =>
  `<div class="item"><div class="main"><span>par <b>Bot</b> -</span><span class="nom">${nom}</span><span>HD</span>` +
  `<span class="sz">${taille}</span><span>hébergeur</span><a href="#">Télécharger</a></div></div>`

beforeEach(() => {
  document.body.innerHTML = ''
})

describe('trouverLignes', () => {
  it('grille de <div> avec une ligne d’en-tête sans taille', () => {
    document.body.innerHTML = `<div class="liste"><div class="entete"><span>Taille</span></div>${ligneGrille('A 1080p', '3.85 Go')}${ligneGrille('B 2160p', '10.82 Go')}${ligneGrille('C', '79.28 Go')}</div>`
    const lignes = trouverLignes(document.body)
    expect(lignes).toHaveLength(3)
    expect(lignes.every((l) => l.classList.contains('ligne'))).toBe(true)
  })

  it('lignes réparties en deux blocs (visible et « voir plus »)', () => {
    document.body.innerHTML =
      `<div class="liste"><div class="visibles">${ligneBloc('A', '73.94 GB')}${ligneBloc('B', '4.80 GB')}</div>` +
      `<div class="cachees">${ligneBloc('C', '9.68 GB')}${ligneBloc('D', '681 MB')}${ligneBloc('E', '2.13 GB')}</div></div>`
    const lignes = trouverLignes(document.body)
    expect(lignes).toHaveLength(5)
    expect(lignes.every((l) => l.classList.contains('item'))).toBe(true)
  })

  it('tableau HTML', () => {
    document.body.innerHTML = '<table><tbody><tr><td>A</td><td>1 Go</td></tr><tr><td>B</td><td>2 Go</td></tr></tbody></table>'
    expect(trouverLignes(document.body).map((l) => l.tagName)).toEqual(['TR', 'TR'])
  })

  it('ignore une taille isolée hors liste, les scripts et les ajouts de Tamis', () => {
    document.body.innerHTML =
      '<aside><p>Espace libre : 12 Go</p></aside><script>"5 Go"</script>' +
      `<ul><li>A 1 Go<span class="${CLASSE_AJOUT}">2 Go</span></li><li>B 3 Go</li></ul>`
    const lignes = trouverLignes(document.body)
    expect(lignes.map((l) => l.tagName)).toEqual(['LI', 'LI'])
  })

  it('ne trouve rien sur une page sans taille ou vide', () => {
    document.body.innerHTML = '<ul><li>Un</li><li>Deux</li></ul>'
    expect(trouverLignes(document.body)).toEqual([])
    document.body.innerHTML = ''
    expect(trouverLignes(document.body)).toEqual([])
  })

  it('ne prend jamais un bloc qui affiche plusieurs tailles pour une ligne', () => {
    document.body.innerHTML = `<div><div class="seul">${ligneBloc('A', '1 GB')}</div><div class="autres">${ligneBloc('B', '2 GB')}${ligneBloc('C', '3 GB')}</div></div>`
    const lignes = trouverLignes(document.body)
    expect(lignes.some((l) => l.classList.contains('autres') || l.classList.contains('seul'))).toBe(false)
    expect(lignes).toHaveLength(2)
  })
})

describe('texteLigne', () => {
  it('sépare les morceaux : taille et mots restent lisibles entre deux éléments', () => {
    document.body.innerHTML = '<div><span>CAM</span><span>2.13 GB</span><button>Révéler</button></div>'
    expect(texteLigne(document.querySelector('div')!)).toBe('CAM 2.13 GB Révéler')
  })
  it('retire ce que Tamis a ajouté', () => {
    document.body.innerHTML = `<li>Film 1 Go<span class="${CLASSE_AJOUT}">Meilleur choix</span></li>`
    expect(texteLigne(document.querySelector('li')!)).toBe('Film 1 Go')
    expect(texteLigne(document.createElement('li'))).toBe('')
  })
})
