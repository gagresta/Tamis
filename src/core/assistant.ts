import { CODECS, sourcesDepart } from './formats'
import { depuisCatalogue, estAutre, type ElementClasse } from './classement'
import { depuisAnciennes, languesPropres, type LangueChoisie } from './langues'
import { tailleConseillee } from './note'
import { APPAREILS, LOGICIELS, MARQUES, valeurEn, type Audio, type Etat } from './materiel'
import { nettoyer, QUATRE_K, type Ecran, type Priorite, type Reglages, type RegleMot } from './reglages'
import { normaliser } from './texte'

export type Son = 'tv' | 'barreDolby' | 'barreDts' | 'ampli'

export interface Reponses {
  marque: string
  annee: number
  definition: Ecran
  logiciel: string
  appareil: string
  son: Son
  langues: LangueChoisie[]
  priorite: Priorite
  tailleMax: number | null
  /** Garder les mots déjà enregistrés en plus de ceux proposés. */
  garder: boolean
}

/** Ce que la chaîne de lecture sait lire. Chaque valeur déduite reste modifiable. */
export interface Capacites {
  /** Écran */
  ecranHdr: Etat
  ecranDv: Etat
  /** Lecteur */
  lecteurHdr: Etat
  lecteurDv: Etat
  hevc: Etat
  av1: Etat
  iso: Etat
  /** Son : lu par le lecteur ou par ce qui est branché derrière. */
  ac3: Etat
  eac3: Etat
  dts: Etat
  truehd: Etat
}
export type Capacite = keyof Capacites
export const CAPACITES_ECRAN: readonly Capacite[] = ['ecranHdr', 'ecranDv']
export const CAPACITES_LECTEUR: readonly Capacite[] = ['lecteurHdr', 'lecteurDv', 'hevc', 'av1', 'iso']
export const CAPACITES_SON: readonly Capacite[] = ['ac3', 'eac3', 'dts', 'truehd']

/**
 * Réponses de départ (14/12/2026) : ce qui couvre le plus de foyers, à corriger à
 * chaque étape.
 */
export const REPONSES_DEPART: Readonly<Reponses> = Object.freeze({
  marque: 'samsung',
  annee: 2020,
  definition: '2160',
  logiciel: 'plex',
  appareil: 'tv',
  son: 'tv',
  // Vide au départ : l'écran de l'assistant propose la langue du navigateur (14/12/2026).
  langues: [],
  priorite: 'equilibre',
  tailleMax: null,
  garder: true,
})

const marqueDe = (id: string) => MARQUES.find((m) => m.id === id) ?? MARQUES.find((m) => m.id === 'autre')!
const appareilDe = (id: string) => APPAREILS.find((a) => a.id === id) ?? APPAREILS.find((a) => a.id === 'autre')!
export const logicielDe = (id: string) => LOGICIELS.find((l) => l.id === id) ?? LOGICIELS.find((l) => l.id === 'autre')!

/** Ce que l'installation derrière le lecteur joue, format par format. */
function chaine(son: Son, dtsTele: Etat, truehdTele: Etat): Record<'ac3' | 'eac3' | 'dts' | 'truehd', Etat> {
  switch (son) {
    // La télé ne décode pas le TrueHD : sans barre ni ampli, il n'est pas joué.
    case 'tv': return { ac3: true, eac3: true, dts: dtsTele, truehd: false }
    // Par la télé (ARC / eARC) : le DTS ne passe que si la télé le laisse passer.
    case 'barreDolby': return { ac3: true, eac3: true, dts: false, truehd: truehdTele }
    case 'barreDts': return { ac3: true, eac3: true, dts: dtsTele, truehd: truehdTele }
    case 'ampli': return { ac3: true, eac3: true, dts: true, truehd: true }
  }
}

/** Format lu : décodé par le lecteur, ou relayé et joué derrière. */
function audio(lecteur: Audio, derriere: Etat): Etat {
  if (lecteur === 'decode' || lecteur === 'decode+passthrough') return true
  if (lecteur === 'non') return false
  if (lecteur === 'a_verifier') return derriere === false ? false : 'a_verifier'
  return derriere
}

/** Capacités déduites des réponses (données de materiel.ts). */
export function deduire(r: Reponses): Capacites {
  const m = marqueDe(r.marque)
  const a = appareilDe(r.appareil)
  const l = logicielDe(r.logiciel)
  const quatreK = r.definition === '2160'
  const derriere = chaine(r.son, valeurEn(m.dts, r.annee), valeurEn(m.truehd, r.annee))
  // L'appli de la télé a les capacités de la télé.
  const surTele = a.id === 'tv'
  return {
    // Une télé Full HD ou HD n'affiche pas le HDR (en général : à corriger au besoin).
    ecranHdr: quatreK ? valeurEn(m.hdr10, r.annee) : false,
    ecranDv: quatreK ? valeurEn(m.dolbyVision, r.annee) : false,
    lecteurHdr: surTele ? true : a.hdr10,
    lecteurDv: surTele ? true : a.dolbyVision,
    hevc: a.hevc,
    av1: a.av1,
    // Kodi et VLC ouvrent eux-mêmes les images de disque, quel que soit l'appareil.
    iso: l.iso ? true : a.iso,
    ac3: audio(a.ac3, derriere.ac3),
    eac3: audio(a.eac3, derriere.eac3),
    dts: surTele ? derriere.dts : audio(a.dts, derriere.dts),
    truehd: audio(a.truehd, derriere.truehd),
  }
}

/** Ce que l'assistant retient : une valeur « à vérifier » compte comme non lue, par prudence. */
export function lu(e: Etat): boolean {
  return e === true
}

const CAMERA = ['CAM', 'HDCAM', 'TS', 'TELESYNC', 'TC']
const HDR = ['HDR', 'HDR10', 'HDR10Plus']
const DV = ['DV', 'DoVi', 'Dolby Vision']
const DISQUE = ['ISO', 'BDMV', 'COMPLETE BLURAY', 'FULL BLURAY']

/**
 * Codecs classés d'après le lecteur (14/12/2026), pour qui ne connaît pas ces noms : le
 * H.265 donne la même image dans un fichier plus petit, il passe en tête quand le lecteur
 * le lit ; sinon le H.264, lu partout. L'AV1 suit s'il est lu (sinon il est écarté par les
 * mots). Les codecs ajoutés à la main sont gardés à la fin si l'on garde ses réglages.
 */
export function codecsProposes(c: Capacites, actuels: readonly ElementClasse[], garder: boolean): ElementClasse[] {
  const ids = lu(c.hevc) ? ['h265', 'h264'] : ['h264', 'h265']
  if (lu(c.av1)) ids.push('av1')
  const proposes = depuisCatalogue(ids, CODECS).map((e) => {
    const deja = garder ? actuels.find((x) => x.id === e.id) : undefined
    return deja ? { ...e, mots: [...deja.mots] } : e
  })
  const enPlus = garder ? actuels.filter((x) => estAutre(x.id)).map((x) => ({ ...x, mots: [...x.mots] })) : []
  return [...proposes, ...enPlus]
}

/** Définition retenue : celle de l'écran, plafonnée par le lecteur. */
export function definitionRetenue(r: Reponses): Ecran {
  const max = appareilDe(r.appareil).definitionMax
  return max === '1080' && r.definition === '2160' ? '1080' : r.definition
}

/**
 * Mots et réglages proposés. Un serveur qui convertit (Plex, Jellyfin, Emby) règle le son
 * sans effort : aucun format audio n'est alors écarté. La vidéo, elle, coûte cher à
 * convertir : un HDR ou un Dolby Vision non affiché est écarté, sauf en 4K, que le
 * serveur convertit pour l'écran (règle validée le 14/12/2026).
 */
export function proposer(r: Reponses, c: Capacites, actuels: Reglages): Reglages {
  const serveur = logicielDe(r.logiciel).conversion
  const sauf = serveur && r.definition !== '2160' ? [...QUATRE_K] : []
  const regles: RegleMot[] = CAMERA.map((mot) => ({ mot, sauf: [] }))
  const ajouter = (mots: readonly string[], exceptions: readonly string[] = []) => {
    for (const mot of mots) regles.push({ mot, sauf: [...exceptions] })
  }
  if (!lu(c.ecranHdr) || !lu(c.lecteurHdr)) ajouter(HDR, sauf)
  if (!lu(c.ecranDv) || !lu(c.lecteurDv)) ajouter(DV, sauf)
  if (!lu(c.av1)) ajouter(['AV1'])
  if (!lu(c.iso)) ajouter(DISQUE)
  if (!serveur) {
    if (!lu(c.ac3)) ajouter(['AC3'])
    if (!lu(c.eac3)) ajouter(['EAC3', 'DDP'])
    // Un fichier DTS-HD contient un cœur DTS : seul « DTS » compte.
    if (!lu(c.dts)) ajouter(['DTS'])
    if (!lu(c.truehd)) ajouter(['TrueHD'])
  }
  const enPlus = r.garder ? actuels.bloques : []
  const vus = new Set(regles.map((x) => normaliser(x.mot)))
  for (const x of enPlus) if (!vus.has(normaliser(x.mot))) regles.push(x)
  return nettoyer({
    ...actuels,
    bloques: regles,
    // Les langues ont leur propre réglage (14/12/2026) : leurs mots ne restent pas en bonus,
    // sinon ils compteraient deux fois.
    preferes: r.garder ? actuels.preferes : [],
    langues: r.langues.map((l) => ({ ...l, mots: [...l.mots] })),
    codecs: codecsProposes(c, actuels.codecs, r.garder),
    // Les sources ne dépendent pas du matériel : l'ordre de chacun est gardé s'il le souhaite.
    sources: r.garder ? actuels.sources : sourcesDepart(),
    // Le HDR ne mérite des points que si toute la chaîne l'affiche.
    hdr4k: lu(c.ecranHdr) && lu(c.lecteurHdr),
    ecran: definitionRetenue(r),
    priorite: r.priorite,
    tailleIdeale: tailleConseillee(definitionRetenue(r), r.priorite),
    tailleMax: r.tailleMax,
  })
}

/** Réponses valides à partir d'une saisie quelconque (valeurs inconnues → départ). */
export function reponsesPropres(brut: Partial<Reponses>): Reponses {
  const b = { ...REPONSES_DEPART, ...brut }
  // Réponses d'avant le 14/12/2026 : une langue (« langue »), puis préférée et secondaire.
  const ancien = brut as { langue?: unknown; languePreferee?: unknown; langueSecondaire?: unknown }
  const langues = Array.isArray(brut.langues)
    ? languesPropres(brut.langues)
    : depuisAnciennes(ancien.languePreferee ?? ancien.langue, ancien.langueSecondaire)
  const annee = Number.isInteger(b.annee) && b.annee >= 2014 && b.annee <= 2026 ? b.annee : REPONSES_DEPART.annee
  return {
    marque: MARQUES.some((m) => m.id === b.marque) ? b.marque : 'autre',
    annee,
    definition: b.definition === '1080' || b.definition === '720' ? b.definition : '2160',
    logiciel: LOGICIELS.some((l) => l.id === b.logiciel) ? b.logiciel : 'autre',
    appareil: APPAREILS.some((a) => a.id === b.appareil) ? b.appareil : 'autre',
    son: (['tv', 'barreDolby', 'barreDts', 'ampli'] as const).includes(b.son) ? b.son : 'tv',
    langues,
    priorite: b.priorite === 'taille' || b.priorite === 'qualite' ? b.priorite : 'equilibre',
    tailleMax: typeof b.tailleMax === 'number' && b.tailleMax > 0 && b.tailleMax <= 2000 ? b.tailleMax : null,
    garder: b.garder !== false,
  }
}

