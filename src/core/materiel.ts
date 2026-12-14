/**
 * Capacités du matériel, pour l'assistant (recherche du 14/12/2026, sources ci-dessous).
 * Règle : une valeur non confirmée par une source vaut 'a_verifier', jamais une supposition.
 * L'assistant ne fait que pré-remplir : l'utilisateur corrige tout ce qui est déduit.
 */

export type Etat = boolean | 'a_verifier'
export type Audio = 'decode' | 'passthrough' | 'decode+passthrough' | 'non' | 'a_verifier'

/** Valeur d'une capacité par plage d'années de modèle. */
export interface Plage {
  de: number
  a: number
  valeur: Etat
}

export interface Marque {
  id: string
  nom: string
  /** HDR10 sur les modèles 4K. */
  hdr10: Plage[]
  dolbyVision: Plage[]
  /** DTS décodé ou relayé par la télé (applis intégrées, HDMI, ARC). */
  dts: Plage[]
  /** TrueHD / Atmos relayé en eARC vers une barre ou un ampli. */
  truehd: Plage[]
  sources: string[]
}

export const ANNEE_MIN = 2014
export const ANNEE_MAX = 2026

const p = (de: number, a: number, valeur: Etat): Plage => ({ de, a, valeur })
/** L'eARC (HDMI 2.1) n'existe pas sur les télés d'avant 2019. */
const SANS_EARC = p(2014, 2018, false)

export const MARQUES: readonly Marque[] = [
  {
    id: 'samsung', nom: 'Samsung',
    hdr10: [p(2014, 2014, false), p(2015, 2015, 'a_verifier'), p(2016, 2026, true)],
    // Samsung ne paie pas la licence Dolby Vision.
    dolbyVision: [p(2014, 2026, false)],
    dts: [p(2014, 2017, true), p(2018, 2026, false)],
    truehd: [SANS_EARC, p(2019, 2019, 'a_verifier'), p(2020, 2026, true)],
    sources: [
      'https://developer.samsung.com/smarttv/develop/specifications/media-specifications/2018-tv-video-specifications.html',
      'https://www.samsung.com/my/support/tv-audio-video/how-to-troubleshoot-using-dts/',
      'https://www.samsung.com/ca/support/tv-audio-video/samsung-tv-earc',
      'https://www.techradar.com/news/dolby-vision-on-samsung-tvs-why-isnt-it-supported',
    ],
  },
  {
    id: 'lg', nom: 'LG',
    hdr10: [p(2014, 2014, false), p(2015, 2015, 'a_verifier'), p(2016, 2026, true)],
    dolbyVision: [p(2014, 2015, false), p(2016, 2026, true)],
    // Retiré en 2020, revenu en 2023, retiré de nouveau en 2025.
    dts: [p(2014, 2018, 'a_verifier'), p(2019, 2019, true), p(2020, 2022, false), p(2023, 2024, true), p(2025, 2025, false), p(2026, 2026, 'a_verifier')],
    truehd: [SANS_EARC, p(2019, 2026, 'a_verifier')],
    sources: [
      'https://www.lg.com/us/PDF/press-release/CES2016_LG_NEW_4K_HDR_ENABLED_OLED_TV_LINEUP_01_05_16_FINAL.pdf',
      'https://www.techradar.com/televisions/lg-removes-dts-audio-from-its-2025-tvs-heres-what-that-means-in-practice',
      'https://www.avpasion.com/lg-recorta-puerto-hdmi-21-smart-tv-2020/',
    ],
  },
  {
    id: 'sony', nom: 'Sony',
    hdr10: [p(2014, 2014, false), p(2015, 2016, 'a_verifier'), p(2017, 2026, true)],
    dolbyVision: [p(2014, 2015, false), p(2016, 2016, 'a_verifier'), p(2017, 2026, true)],
    dts: [p(2014, 2026, 'a_verifier')],
    truehd: [SANS_EARC, p(2019, 2026, 'a_verifier')],
    sources: [
      'https://www.soundandvision.com/content/sony-roll-out-dolby-vision-tv-update-january',
      'https://helpguide.sony.net/tv/hga1/v1/af/04-04_04.html',
    ],
  },
  {
    id: 'philips', nom: 'Philips',
    hdr10: [p(2014, 2017, 'a_verifier'), p(2018, 2026, true)],
    dolbyVision: [p(2014, 2018, false), p(2019, 2026, true)],
    dts: [p(2014, 2022, 'a_verifier'), p(2023, 2023, true), p(2024, 2026, 'a_verifier')],
    truehd: [SANS_EARC, p(2019, 2026, 'a_verifier')],
    sources: [
      'https://www.trustedreviews.com/news/philips-announces-oled-804-oled-854-tvs-3650046',
      'https://www.documents.philips.com/assets/20230220/2ba53f37efaa46739d5dafaf00723814.pdf',
    ],
  },
  {
    id: 'panasonic', nom: 'Panasonic',
    hdr10: [p(2014, 2016, 'a_verifier'), p(2017, 2026, true)],
    dolbyVision: [p(2014, 2018, false), p(2019, 2026, true)],
    dts: [p(2014, 2026, 'a_verifier')],
    truehd: [SANS_EARC, p(2019, 2026, 'a_verifier')],
    sources: [
      'https://www.hdtvtest.co.uk/news/Panasonics-2017-TVs-Finally-Get-HDR10-Support',
      'https://cdrinfo.com/d7/content/panasonic%E2%80%99s-gz2000-oled-tv-supports-dolby-vision-dolby-atmos-and-hdr10',
    ],
  },
  {
    id: 'tcl', nom: 'TCL',
    hdr10: [p(2014, 2018, 'a_verifier'), p(2019, 2026, true)],
    // Selon la gamme : l'entrée de gamme peut s'en passer.
    dolbyVision: [p(2014, 2018, false), p(2019, 2026, 'a_verifier')],
    dts: [p(2014, 2026, 'a_verifier')],
    truehd: [SANS_EARC, p(2019, 2026, 'a_verifier')],
    sources: ['https://www.tcl.com/eu/en/news/at-ifa-2019-tcl-launches-three-innovative-4k-tv-series-for-europe-leveraging-the-power-of-mini-led-android-tv-onkyo-sound-and-tcl-ai-in'],
  },
  {
    id: 'hisense', nom: 'Hisense',
    hdr10: [p(2014, 2017, 'a_verifier'), p(2018, 2026, true)],
    dolbyVision: [p(2014, 2017, false), p(2018, 2026, 'a_verifier')],
    dts: [p(2014, 2023, 'a_verifier'), p(2024, 2024, true), p(2025, 2026, 'a_verifier')],
    truehd: [SANS_EARC, p(2019, 2026, 'a_verifier')],
    sources: [
      'https://hdtvpolska.com/telewizory-hisense-oled-wchodza-do-sprzedazy-w-europie/',
      'https://rtings.com/tv/reviews/hisense/u8-u8n',
    ],
  },
  {
    id: 'autre', nom: '',
    hdr10: [p(2014, 2026, 'a_verifier')],
    dolbyVision: [p(2014, 2026, 'a_verifier')],
    dts: [p(2014, 2026, 'a_verifier')],
    truehd: [SANS_EARC, p(2019, 2026, 'a_verifier')],
    sources: [],
  },
]

export interface Appareil {
  id: string
  nom: string
  /** Définition maximale de sortie. */
  definitionMax: '2160' | '1080' | null
  hdr10: Etat
  dolbyVision: Etat
  /** H.265 / HEVC (14/12/2026) : décide du codec mis en tête par l'assistant. */
  hevc: Etat
  av1: Etat
  /** Images de disque (ISO, BDMV) : seuls quelques lecteurs locaux les ouvrent. */
  iso: Etat
  ac3: Audio
  eac3: Audio
  dts: Audio
  truehd: Audio
  sources: string[]
}

export const APPAREILS: readonly Appareil[] = [
  {
    id: 'ccgtv-hd', nom: '', definitionMax: '1080',
    hdr10: true, dolbyVision: false, hevc: true, av1: true, iso: false,
    ac3: 'passthrough', eac3: 'passthrough', dts: 'a_verifier', truehd: 'a_verifier',
    sources: ['https://support.google.com/chromecast/answer/3046409?hl=en', 'https://www.cnx-software.com/2022/09/23/chromecast-with-google-tv-hd-amlogic-s805x2-cpu-av1-video/'],
  },
  {
    id: 'ccgtv-4k', nom: '', definitionMax: '2160',
    hdr10: true, dolbyVision: true, hevc: true, av1: false, iso: false,
    ac3: 'passthrough', eac3: 'passthrough', dts: 'a_verifier', truehd: 'non',
    sources: ['https://support.google.com/chromecast/answer/3046409?hl=en', 'https://developers.google.com/cast/docs/media'],
  },
  {
    id: 'gtv-streamer', nom: 'Google TV Streamer (2024)', definitionMax: '2160',
    hdr10: true, dolbyVision: true, hevc: true, av1: true, iso: false,
    ac3: 'decode+passthrough', eac3: 'decode+passthrough', dts: 'a_verifier', truehd: 'non',
    sources: ['https://developers.google.com/cast/docs/media', 'https://www.aftvnews.com/google-tv-streamer-does-not-support-dolby-truehd-dts-hd-or-dtsx-audio-passthrough/'],
  },
  {
    id: 'shield-2019', nom: 'Nvidia Shield TV (2019)', definitionMax: '2160',
    hdr10: true, dolbyVision: true, hevc: true, av1: false, iso: 'a_verifier',
    ac3: 'decode+passthrough', eac3: 'decode+passthrough', dts: 'passthrough', truehd: 'passthrough',
    sources: ['https://www.nvidia.com/en-gb/shield/shield-tv-pro', 'https://www.anandtech.com/show/15040'],
  },
  {
    id: 'ftv-4kmax-2', nom: 'Fire TV Stick 4K Max (2023)', definitionMax: '2160',
    hdr10: true, dolbyVision: true, hevc: true, av1: true, iso: false,
    ac3: 'decode+passthrough', eac3: 'decode+passthrough', dts: 'passthrough', truehd: 'passthrough',
    sources: ['https://developer.amazon.com/docs/device-specs/device-specifications-fire-tv-streaming-media-player.html'],
  },
  {
    // AV1 selon la génération : oui sur celle de 2026 (Vega OS), non sur celle de 2024.
    id: 'ftv-hd', nom: 'Fire TV Stick HD', definitionMax: '1080',
    hdr10: true, dolbyVision: false, hevc: true, av1: 'a_verifier', iso: false,
    ac3: 'passthrough', eac3: 'passthrough', dts: 'passthrough', truehd: 'non',
    sources: ['https://developer.amazon.com/docs/device-specs/device-specifications-fire-tv-streaming-media-player.html'],
  },
  {
    // Les applis décodent DTS et TrueHD en PCM : lus, sans l'Atmos ni le DTS:X.
    id: 'appletv-4k-3', nom: 'Apple TV 4K (2022)', definitionMax: '2160',
    hdr10: true, dolbyVision: true, hevc: true, av1: false, iso: false,
    ac3: 'decode+passthrough', eac3: 'decode+passthrough', dts: 'decode', truehd: 'decode',
    sources: ['https://support.apple.com/en-us/111839', 'https://community.firecore.com/t/infuse-app-still-not-handling-atmos-format-well-on-apple-tv/53949.md'],
  },
  {
    id: 'xiaomi-box-s-2', nom: '', definitionMax: '2160',
    // La fiche cite « Dolby Audio » et « DTS-HD » sans dire décodé ou relayé.
    hdr10: 'a_verifier', dolbyVision: true, hevc: true, av1: 'a_verifier', iso: false,
    ac3: 'a_verifier', eac3: 'a_verifier', dts: 'a_verifier', truehd: 'a_verifier',
    sources: ['https://www.mi.com/global/product/xiaomi-tv-box-s-2nd-gen/specs'],
  },
  {
    // L'appli de la télé : ses capacités sont celles de la télé, à vérifier sur sa fiche.
    id: 'tv', nom: '', definitionMax: null,
    hdr10: 'a_verifier', dolbyVision: 'a_verifier', hevc: 'a_verifier', av1: 'a_verifier', iso: false,
    ac3: 'decode', eac3: 'a_verifier', dts: 'a_verifier', truehd: 'non',
    sources: [],
  },
  {
    id: 'autre', nom: '', definitionMax: null,
    hdr10: 'a_verifier', dolbyVision: 'a_verifier', hevc: 'a_verifier', av1: 'a_verifier', iso: 'a_verifier',
    ac3: 'a_verifier', eac3: 'a_verifier', dts: 'a_verifier', truehd: 'a_verifier',
    sources: [],
  },
]

export interface Logiciel {
  id: string
  nom: string
  /** Un serveur convertit ce que l'appareil ne lit pas (le son sans peine, la vidéo au prix d'un gros effort). */
  conversion: boolean
  /** Ouvre lui-même les images de disque. */
  iso: boolean
  sources: string[]
}

export const LOGICIELS: readonly Logiciel[] = [
  { id: 'plex', nom: 'Plex', conversion: true, iso: false, sources: ['https://support.plex.tv/articles/115002178853-using-hardware-accelerated-streaming/', 'https://support.plex.tv/articles/hdr-to-sdr-tone-mapping/'] },
  { id: 'jellyfin', nom: 'Jellyfin', conversion: true, iso: false, sources: ['https://jellyfin.org/docs/general/post-install/transcoding/hardware-acceleration/'] },
  { id: 'emby', nom: 'Emby', conversion: true, iso: false, sources: ['https://emby.media/premiere.html'] },
  { id: 'kodi', nom: 'Kodi', conversion: false, iso: true, sources: ['https://kodi.wiki/view/Features_and_supported_formats'] },
  { id: 'infuse', nom: 'Infuse', conversion: false, iso: false, sources: ['https://apps.apple.com/us/app/infuse/id1136220934'] },
  { id: 'vlc', nom: 'VLC', conversion: false, iso: true, sources: ['https://www.videolan.org/vlc/features.html'] },
  { id: 'autre', nom: '', conversion: false, iso: false, sources: [] },
]

export const CONSULTE = '2026-12-14'

/** Valeur d'une capacité pour une année ; hors plages connues : à vérifier. */
export function valeurEn(plages: readonly Plage[], annee: number): Etat {
  return plages.find((x) => annee >= x.de && annee <= x.a)?.valeur ?? 'a_verifier'
}
