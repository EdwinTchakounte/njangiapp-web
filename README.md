<p align="center"><img src="public/brand/njangiapp-logo.png" alt="NjangiApp" width="220"></p>

# NjangiApp : site vitrine et tableau de bord web

NjangiApp tient les comptes d'une réunion ou d'une tontine : séances, cotisations, caisses, prêts, secours et
documents PDF. Ce dépôt contient la partie web du projet :

- la **vitrine** publique (présentation, forfaits, guides, pages juridiques) ;
- le **tableau de bord** de chaque réunion (président, trésorier, secrétaire, adhérents) ;
- la **console** d'administration de la plateforme.

L'API (FastAPI, PostgreSQL) et l'application mobile (Flutter) ne sont pas dans ce dépôt. La vitrine s'affiche seule ;
la connexion et le tableau de bord ont besoin de l'API.

| Vitrine | Tableau de bord |
|---|---|
| ![Vitrine](docs/captures/01_vitrine_accueil.png) | ![Tableau de bord](docs/captures/04_tableau_de_bord.png) |
| **Fiche d'une séance** | **Caisses** |
| ![Séance](docs/captures/06_seance_detail.png) | ![Caisses](docs/captures/08_caisses.png) |

**Technologies** : Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, Vitest.

## En ligne

Le site est en service à l'adresse <https://njangiapp.horus-lab.com>.

## Pages

| Adresse | Contenu |
|---|---|
| `/fr` (ou `/en`) | vitrine, forfaits, guides, connexion, invitation, console `/admin` |
| `<slug>.<domaine>/fr` | espace d'une réunion : tableau de bord, séances, cotisations, tontines, caisses, prêts, secours, sorties, états, membres, règles |

## Développement

```bash
pnpm install
cp .env.example .env.local
pnpm dev                       # http://localhost:3610 ; API attendue sur http://localhost:8620/api/v1
```

Espace d'une réunion en local, au choix :
- `http://test.localhost:3610/fr`, avec le sous-domaine (les navigateurs résolvent `*.localhost`) ;
- `http://localhost:3610/fr/r/test`, par le chemin.

## Ce qu'il faut savoir

- **Routage par hôte** (`src/proxy.ts` → `src/lib/routing.ts`) : un sous-domaine `<slug>.NEXT_PUBLIC_ROOT_DOMAIN`, ou
  l'en-tête `X-Org-Slug` posé par nginx, est réécrit vers `/<langue>/r/<slug>/…`. L'hôte principal sans langue est
  redirigé vers `/fr` (ou `/en`).
- **Une session par origine** : le site principal et chaque sous-domaine ont leur propre stockage. Pour ouvrir une
  réunion depuis le site principal, le jeton de renouvellement est confié une fois au sous-domaine par le fragment
  `#rt=` (`src/lib/session.tsx`, `r/[slug]/session`). Il est aussitôt renouvelé, donc celui de l'adresse ne vaut plus rien.
- **Client d'API** (`src/lib/api/`) :
  - le jeton Bearer est ajouté à chaque appel, et `X-Organization-Id` est obligatoire sur `/org/*` ;
  - un seul renouvellement de session à la fois, sous le verrou `navigator.locks` « njangi-refresh » ;
  - les erreurs RFC 9457 deviennent des `ApiError {status, code, detail}`. Les messages sont traduits par `code` (`t.errors`).
- **Textes** : `src/i18n/fr.ts` (référence) et `en.ts`. Une clé absente en anglais fait échouer le typage.
- **Règles d'une réunion** : rendu générique et traduit (`src/lib/rules-format.ts`). Les taux sont en points de base,
  les montants en XAF, et les jours vont de 0 (lundi) à 6 (dimanche).
- **Droits** : ils servent seulement à l'affichage (`my_permissions`, `*` pour le super-admin). Le serveur fait foi.
- `pnpm gen:api` produit `src/lib/api/schema.d.ts` depuis l'OpenAPI du backend (`API_OPENAPI_URL` pour une autre adresse).

## Direction artistique

Système de design NjangiApp v1, commun au web, au mobile et aux PDF :
- fond blanc, sections alternées très claires, couleur qui guide sans remplir ;
- vert #0E8A3E en primaire, orange #F57C00 en accent ;
- icônes Lucide dans des bulles teintées, une teinte par domaine (argent, membres, séances, rapports…) ;
- ombres neutres et diffuses, rayons de 12 à 24 px ;
- logo : emblème au cauri, nom NjangiApp en dessous (`public/brand/`).

Les jetons (couleurs, rayons, ombres, animations) ne sont écrits que dans `src/app/globals.css`. Les composants
partagés sont dans `src/components/ui/`, ceux de la vitrine dans `src/components/site/`.

Les états (compte rendu, état financier, situation d'un adhérent) s'affichent sur une feuille blanche
(`src/components/paper/paper.tsx`, `src/components/org/report-sheets.tsx`) : filets fins et montants alignés.
Le bouton « Télécharger le PDF » appelle la route `.pdf` de l'API avec le jeton. Montants et états
d'échéance : `src/lib/format.ts`.

## Vérifications

```bash
pnpm typecheck && pnpm lint && pnpm test
NEXT_PUBLIC_API_URL=https://api.njangiapp.horus-lab.com/api/v1 NEXT_PUBLIC_SITE_URL=https://njangiapp.horus-lab.com \
NEXT_PUBLIC_MEDIA_URL=https://media.njangiapp.horus-lab.com NEXT_PUBLIC_ROOT_DOMAIN=njangiapp.horus-lab.com pnpm build
# NEXT_DIST_DIR=.next-build : compilation de vérification sans écraser .next
```

## Image Docker

`Dockerfile` : arguments de construction `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_MEDIA_URL`,
`NEXT_PUBLIC_ROOT_DOMAIN`. Tous sont obligatoires : la compilation de production échoue s'il en manque un.
`Dockerfile.prebuilt` reprend une compilation faite sur le poste.

## Crédits des photos

Les photos de `public/photos/` viennent de Wikimedia Commons. Elles ont été recadrées et redimensionnées ;
le registre `src/lib/photos.ts` porte leurs crédits, aussi affichés dans les mentions légales du site.

| Fichier | Titre | Auteur | Licence |
|---|---|---|---|
| `groupe.jpg` | [August Meeting](https://commons.wikimedia.org/wiki/File:August_Meeting.jpg) | Beendy234 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `marche.jpg` | [Cameroon - Foumban market](https://commons.wikimedia.org/wiki/File:Cameroon_-_Foumban_market.jpg) | Elin | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| `vendeuses.jpg` | [Avocados Sellers in Mbouda - Cameroon](https://commons.wikimedia.org/wiki/File:Avocados_Sellers_in_Mbouda_-_Cameroon.jpg) | Bediong | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `clan.jpg` | [Clan d'âge](https://commons.wikimedia.org/wiki/File:Clan_d%27%C3%A2ge.jpg) | Prosper Pérez | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
