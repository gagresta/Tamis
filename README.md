# Tamis

*[English version](README.en.md)*

**Tamis** est une extension pour **Brave** et **Chrome** qui vous aide à choisir la bonne version
d'un film ou d'une série dans une liste. Sur les sites que vous choisissez, elle **écarte** les
lignes qui ne vous conviennent pas, **met en évidence le meilleur choix** pour votre écran, votre
lecteur, vos langues et la place disponible, puis **classe** les lignes du meilleur au moins bon.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/captures/fr/page-sombre.webp">
  <img src="docs/captures/fr/page-clair.webp" alt="Une liste de versions : le meilleur choix encadré en vert, une alternative en orange, les lignes écartées atténuées avec leur raison" width="804">
</picture>

- Gratuit, sans compte, sans publicité ; **aucune donnée personnelle ne quitte votre navigateur**.
- N'agit que sur les sites que vous activez, rien ne tourne ailleurs.
- En français et en anglais, thème clair et sombre, utilisable au clavier.

## Installer

Tamis n'est pas sur le Chrome Web Store : il s'installe en quelques clics depuis GitHub.

1. Ouvrez la page [**Releases**](https://github.com/gagresta/Tamis/releases/latest) et téléchargez
   `Tamis-<version>.zip`.
2. Décompressez-le dans un dossier que vous garderez (Tamis le lit à chaque démarrage).
3. Ouvrez `brave://extensions` ou `chrome://extensions` et activez le **Mode développeur**
   (en haut à droite).
4. Cliquez sur **Charger l'extension non empaquetée** et choisissez le dossier décompressé.
5. Épinglez Tamis : icône puzzle de la barre d'outils, puis l'épingle à côté de Tamis.

**Mettre à jour** : quand une version sort, une pastille ↑ apparaît sur l'icône de Tamis.
1. Dans la fenêtre de Tamis, cliquez sur **Mettre à jour** : le fichier se télécharge et son dossier s'ouvre.
2. Décompressez-le dans le dossier de Tamis, en remplaçant les fichiers.
3. Cliquez sur **Recharger Tamis**. Les réglages sont conservés, même si vous changez de dossier.

> Venant d'une version 0.8 ou antérieure : exportez vos réglages avant la mise à jour et
> réimportez-les après. Depuis la 0.9, Tamis garde le même identifiant quel que soit son dossier,
> et ce passage n'est plus nécessaire.

## Premiers pas

À l'installation, un **assistant** pose quelques questions (votre télé, votre lecteur, votre son,
vos langues, la taille des fichiers) et propose des réglages, que vous validez ou modifiez.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/captures/fr/assistant-sombre.webp">
  <img src="docs/captures/fr/assistant-clair.webp" alt="L'assistant de configuration, étape par étape" width="736">
</picture>

Ensuite, sur la page d'un site de versions, cliquez sur l'icône de Tamis puis sur
**Activer sur ce site**. Le navigateur demande l'accès à ce site une seule fois ; l'interrupteur
à côté du nom du site l'éteint.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/captures/fr/fenetre-sombre.webp">
  <img src="docs/captures/fr/fenetre-clair.webp" alt="La fenêtre de Tamis sur un site activé : meilleur choix, alternative et mots repérés" width="320">
</picture>

## Ce que fait Tamis

### Écarter les lignes qui ne vous conviennent pas

Une ligne qui contient un **mot qui écarte** reçoit un liseré rouge, devient atténuée et affiche
la raison (« Écarté : CAM »). Vous pouvez aussi choisir de la **cacher**. Un mot peut avoir des
**exceptions** : « HDR, sauf 2160p, 4K, UHD » écarte le HDR seulement quand l'écran ne le lit pas.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/captures/fr/exceptions-sombre.webp">
  <img src="docs/captures/fr/exceptions-clair.webp" alt="Un mot qui écarte et ses exceptions" width="710">
</picture>

Pour ajouter des mots sans les taper : **sélectionnez du texte** dans la page, **clic droit** →
**Tamis** → **Écarter les lignes avec ces mots…** ou **Ajouter en mots bonus…**. Le texte est
découpé aux points et aux espaces ; les doublons et les mots présents sur toutes les lignes sont
signalés.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/captures/fr/clic-droit-sombre.webp">
  <img src="docs/captures/fr/clic-droit-clair.webp" alt="La fenêtre de confirmation après un clic droit" width="446">
</picture>

### Désigner le meilleur choix

Chaque ligne restante reçoit des points selon :

| Critère | Points |
| --- | --- |
| Définition égale à celle de l'écran | 60 (au-dessus : 52 ; un cran en dessous : 35 ; deux : 15) |
| Source, selon votre ordre | 25 pour la 1re, puis 3 de moins à chaque rang ; source inconnue 10 |
| Codec, selon votre ordre | +6, +4, +2 |
| HDR (écran 4K, réglage « Favoriser le HDR ») | +4 |
| Vos langues, par rang | +18, +8, +4 |
| Chaque mot bonus (trois au plus) | +6 |

**Codecs** et **sources** se classent comme les langues, avec les flèches ↑ ↓. Au départ :
H.265 (x265), H.264 (x264), AV1 pour les codecs ; Remux, Blu-ray, WEB, BDRip, HDLight, WEBRip,
HDTV, DVD, caméra pour les sources. Chacun peut modifier les mots de chaque élément, en ajouter
depuis le catalogue (VC-1, MPEG-2, XviD, VP9, H.266…) ou créer le sien avec « Autre » ; l'assistant
classe les codecs d'après le lecteur.

Puis Tamis retire des points selon l'écart à la **taille visée** : 100 Mo de plus ne coûtent
presque rien, le double coûte autant que la moitié. Une ligne au-dessus de votre **taille
maximum** n'est jamais choisie.

En plus du **meilleur choix** (cadre vert), deux alternatives peuvent apparaître :
**Le plus léger** (cadre bleu) et **Meilleure image** (cadre orange). Un clic sur un choix dans la
fenêtre de Tamis fait défiler la page jusqu'à sa ligne.

### Langues

Classez jusqu'à **trois langues** parmi 24 (français de France, du Québec, de Belgique, version
originale, anglais, allemand, espagnol…) ou créez la vôtre. Chaque langue est reconnue à ses
mots (VFF, TRUEFRENCH, VOSTFR, GERMAN…), modifiables. « MULTi » (plusieurs pistes) est rangé dans
« Version originale » ; ajoutez-le à votre langue si, sur vos sites, il l'inclut toujours.

### Mots repérés

La fenêtre de Tamis propose les **codifications** présentes sur la page et pas encore réglées
(AC3, TrueHD, 10bit…) : un clic les range dans les mots qui écartent ou les mots bonus, ou les
ignore pour de bon.

### Sauvegarde

Les réglages suivent votre compte du navigateur. **Exporter mes réglages** et **Importer un
fichier** (en bas des réglages) permettent de les garder ou de les copier. Un exemple est fourni :
[`config/exemple-tele-full-hd-plex.json`](config/exemple-tele-full-hd-plex.json) (télé Full HD sans
HDR, Plex sur Chromecast, peu de place).

Le **mode d'emploi** complet, illustré, est dans l'extension : fenêtre de Tamis → **Mode d'emploi**.

## Vie privée

- Tamis ne lit que le texte des pages des sites que vous avez activés, et seulement pour les marquer.
- Rien n'est envoyé nulle part : pas de serveur, pas de statistiques, pas de publicité.
- Seule exception, désactivable (Réglages → Mises à jour) : chaque jour, semaine ou mois selon
  votre choix (chaque semaine au départ), Tamis demande à GitHub le numéro de la dernière version publiée. Aucun réglage, site ni page visitée n'est
  envoyé.
- L'accès à un site se rend quand vous le désactivez.

## Limites connues

- Une **ligne** est un élément répété qui affiche une taille (Go, Mo…) : une liste sans tailles
  n'est pas analysée.
- Tamis ne lit que le **texte affiché** : un format non écrit dans le nom ne peut pas être reconnu.
- Un seul meilleur choix par page, même si elle affiche plusieurs listes.
- Le classement ne change que l'affichage : au clavier, l'ordre reste celui du site ; un tableau
  HTML classique n'est pas classé.
- Le navigateur limite chaque liste de mots à environ une centaine d'entrées (stockage synchronisé).

## Contribuer

Les propositions sont les bienvenues, dans le cadre décrit par [CONTRIBUTING.md](CONTRIBUTING.md) :
une modification à la fois, tests et contrôle automatique au vert, textes en français et en anglais.
Projet tenu sur du temps libre : les propositions sont examinées sans délai garanti.

## Licence

Copyright 2026 Tanlong. Publié sous la [PolyForm Strict License 1.0.0](LICENSE.md) :
**usage gratuit à des fins non commerciales**. La modification, la redistribution et tout usage
commercial ne sont pas autorisés, sauf pour proposer une modification à ce dépôt (voir
[CONTRIBUTING.md](CONTRIBUTING.md)).
