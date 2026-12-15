# Contribuer à Tamis

*[English below](#contributing-to-tamis)*

Merci de vouloir améliorer Tamis. Le projet est tenu sur du temps libre : les propositions sont
lues sans délai garanti, et seules celles qui respectent les règles ci-dessous sont examinées.

## Ce que la licence vous permet

Tamis est publié sous la [PolyForm Strict License 1.0.0](LICENSE.md) : usage gratuit à des fins
non commerciales, sans modification ni redistribution. **En plus de cette licence**, l'auteur vous
autorise à copier ce dépôt et à le modifier **dans le seul but de proposer une modification à ce
dépôt** (« pull request »). Publier, distribuer ou vendre une version modifiée reste interdit.

En proposant une modification, vous acceptez qu'elle soit intégrée à Tamis et diffusée sous la
licence du projet, que l'auteur pourra faire évoluer, et vous confirmez en avoir le droit.

## Avant d'écrire du code

- **Un bug ?** Ouvrez un signalement avec le modèle « Bug » : site concerné, ce que vous attendiez,
  ce qui s'est passé, capture si possible.
- **Une idée ?** Ouvrez d'abord une discussion avec le modèle « Idée » : une proposition non
  discutée peut être refusée même si elle est bien faite.

## Règles d'une proposition

1. **Une seule modification par proposition**, petite et expliquée (ce qui change à l'écran).
2. **`pnpm check` passe** : types, lint, tests, construction. Le contrôle automatique de GitHub le
   relance ; une proposition en rouge n'est pas examinée.
3. **Tests** : toute logique nouvelle a ses tests, y compris aux limites (vide, très long, injection).
   Un test existant ne se modifie que si le comportement attendu change, et cela s'explique.
4. **Aucun texte en dur** : chaque texte affiché passe par `static/_locales/fr` **et** `en`.
5. **Accessibilité** : clavier, focus visible, libellés, contrastes AA (4,5:1), cibles de 44 px.
6. **Performance et vie privée** : rien ne tourne sur un site non activé, aucune donnée ne quitte le
   navigateur, aucune nouvelle permission sans justification.
7. **Pas de nouvelle dépendance** sans discussion préalable.
8. Commentaires du code en français, qui disent **pourquoi** plutôt que quoi.

## Démarrer

```bash
pnpm install
pnpm check      # tout vérifier
pnpm watch      # reconstruire à chaque changement
```

Chargez ensuite le dossier `extension` comme extension non empaquetée (voir le README).

---

# Contributing to Tamis

Thank you for wanting to improve Tamis. The project is maintained in spare time: proposals are read
with no guaranteed delay, and only those that follow the rules below are reviewed.

## What the licence allows

Tamis is released under the [PolyForm Strict License 1.0.0](LICENSE.md): free noncommercial use,
without changes or redistribution. **In addition to that licence**, the author allows you to copy
this repository and change it **for the sole purpose of proposing a change to this repository**
(pull request). Publishing, distributing or selling a modified version remains forbidden.

By proposing a change, you agree that it may be included in Tamis and distributed under the
project's licence, which the author may change, and you confirm you have the right to do so.

## Before writing code

- **A bug?** Open an issue with the “Bug” template: site, what you expected, what happened,
  screenshot if possible.
- **An idea?** First open a discussion with the “Idea” template: an undiscussed proposal may be
  declined even if well made.

## Rules for a proposal

1. **One change per pull request**, small and explained (what changes on screen).
2. **`pnpm check` passes**: types, lint, tests, build. GitHub's automatic check runs it again; a red
   pull request is not reviewed.
3. **Tests**: any new logic has tests, edge cases included (empty, very long, injection). An existing
   test changes only if the expected behaviour changes, with an explanation.
4. **No hard-coded text**: every displayed text goes through `static/_locales/fr` **and** `en`.
5. **Accessibility**: keyboard, visible focus, labels, AA contrast (4.5:1), 44 px targets.
6. **Performance and privacy**: nothing runs on a site that is not enabled, no data leaves the
   browser, no new permission without justification.
7. **No new dependency** without prior discussion.
8. Code comments in French, saying **why** rather than what.
