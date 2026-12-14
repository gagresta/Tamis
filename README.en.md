# Tamis

*[Version française](README.md)*

**Tamis** is a **Brave** and **Chrome** extension that helps you pick the right release of a movie or
a series from a list. On the sites you choose, it **sets aside** the rows that don't suit you,
**highlights the best choice** for your screen, player, languages and available space, then
**ranks** the rows from best to worst.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/captures/en/page-sombre.webp">
  <img src="docs/captures/en/page-clair.webp" alt="A release list: best pick framed in green, an alternative in orange, set-aside rows faded with their reason" width="804">
</picture>

- Free, no account, no ads; **no personal data leaves your browser**.
- Acts only on the sites you enable; nothing runs elsewhere.
- French and English, light and dark theme, keyboard friendly.

*Screenshots show the French interface; the extension follows your browser's language.*

## Install

Tamis is not on the Chrome Web Store: it installs in a few clicks from GitHub.

1. Open the [**Releases**](https://github.com/gagresta/Tamis/releases/latest) page and download
   `Tamis-<version>.zip`.
2. Unzip it into a folder you will keep (Tamis reads it at every start).
3. Open `brave://extensions` or `chrome://extensions` and turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the unzipped folder.
5. Pin Tamis: puzzle icon in the toolbar, then the pin next to Tamis.

**Update**: when a version comes out, an ↑ badge appears on the Tamis icon.
1. In the Tamis popup, click **Update**: the file downloads and its folder opens.
2. Unzip it into the Tamis folder, replacing the files.
3. Click **Reload Tamis**. Settings are kept, even if you change folders.

> Coming from version 0.8 or earlier: export your settings before updating and import them
> afterwards. Since 0.9, Tamis keeps the same ID whatever its folder, so this step is no longer
> needed.

## Getting started

On install, a **wizard** asks a few questions (your TV, player, sound, languages, file size) and
proposes settings that you confirm or change.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/captures/en/assistant-sombre.webp">
  <img src="docs/captures/en/assistant-clair.webp" alt="The setup wizard, step by step" width="736">
</picture>

Then, on a release site, click the Tamis icon and **Turn on for this site**. The browser asks for
access to that site once; the switch next to the site name turns it off.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/captures/en/fenetre-sombre.webp">
  <img src="docs/captures/en/fenetre-clair.webp" alt="The Tamis popup on an enabled site: best pick, alternative and words found" width="320">
</picture>

## What Tamis does

### Set aside the rows that don't suit you

A row containing a **blocking word** gets a red edge, is faded and shows the reason. You can also
choose to **hide** it. A word can have **exceptions**: “HDR, except 2160p, 4K, UHD” sets HDR aside
only when the screen can't show it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/captures/en/exceptions-sombre.webp">
  <img src="docs/captures/en/exceptions-clair.webp" alt="A blocking word and its exceptions" width="710">
</picture>

To add words without typing: **select text** on the page, **right-click** → **Tamis** →
**Set aside rows with these words…** or **Add as bonus words…**. The text is split at dots and
spaces; duplicates and words present on every row are flagged.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/captures/en/clic-droit-sombre.webp">
  <img src="docs/captures/en/clic-droit-clair.webp" alt="The confirmation window after a right-click" width="446">
</picture>

### Pick the best choice

Each remaining row scores points for:

| Criterion | Points |
| --- | --- |
| Definition equal to the screen's | 60 (above: 52; one step below: 35; two: 15) |
| Source, in your order | 25 for the 1st, then 3 fewer at each rank; unknown source 10 |
| Codec, in your order | +6, +4, +2 |
| HDR (4K screen, “Favour HDR” setting) | +4 |
| Your languages, by rank | +18, +8, +4 |
| Each bonus word (three at most) | +6 |

**Codecs** and **sources** are ranked like languages, with the ↑ ↓ arrows. At first: H.265 (x265),
H.264 (x264), AV1 for codecs; Remux, Blu-ray, WEB, BDRip, HDLight, WEBRip, HDTV, DVD, camera for
sources. Everyone can edit each item's words, add more from the catalogue (VC-1, MPEG-2, XviD,
VP9, H.266…) or create their own with “Other”; the assistant ranks codecs from the player.

Tamis then removes points by the distance to the **target size**: 100 MB more costs almost
nothing, double costs as much as half. A row above your **maximum size** is never chosen.

Besides the **Best pick** (green frame), two alternatives may show: **Lightest** (blue frame) and
**Best picture** (orange frame). Clicking a choice in the popup scrolls the page to its row.

### Languages

Rank up to **three languages** among 24 (French from France, Quebec or Belgium, original version,
English, German, Spanish…) or create your own. Each language is recognised by its words (VFF,
TRUEFRENCH, VOSTFR, GERMAN…), which you can edit.

### Spotted words

The popup suggests the **codes** found on the page and not yet set (AC3, TrueHD, 10bit…): one click
files them as blocking or bonus words, or ignores them for good.

### Backup

Settings follow your browser account. **Export my settings** and **Import a file** (bottom of the
settings) let you keep or copy them. An example is provided:
[`config/exemple-tele-full-hd-plex.json`](config/exemple-tele-full-hd-plex.json).

The full illustrated **user guide** is inside the extension: Tamis popup → **User guide**.

## Privacy

- Tamis only reads the text of pages on the sites you enabled, only to mark them.
- Nothing is sent anywhere: no server, no analytics, no ads.
- One exception, which can be turned off (Settings → Updates): every day, week or month as you
  choose (every week at first), Tamis asks
  GitHub for the latest published version number. No setting, site or visited page is sent.
- Access to a site is returned when you disable it.

## Known limits

- A **row** is a repeated element showing a size (GB, MB…): a list without sizes is not analysed.
- Tamis only reads the **displayed text**: a format not written in the name can't be recognised.
- One best choice per page, even if it shows several lists.
- Ranking only changes the display: keyboard order stays the site's; a classic HTML table is not ranked.
- The browser limits each word list to about a hundred entries (synced storage).

## Contributing

Proposals are welcome within the frame described in [CONTRIBUTING.md](CONTRIBUTING.md): one change
at a time, tests and automatic check green, texts in French and English. Maintained in spare time:
proposals are reviewed with no guaranteed delay.

## Licence

Copyright 2026 Tanlong. Released under the [PolyForm Strict License 1.0.0](LICENSE.md):
**free use for noncommercial purposes**. Changes, redistribution and any commercial use are not
allowed, except to propose a change to this repository (see [CONTRIBUTING.md](CONTRIBUTING.md)).
