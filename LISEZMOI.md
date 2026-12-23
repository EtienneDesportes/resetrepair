# Reset Lab, site

- `site/` : le site prêt à publier.
- `build.mjs`, `src/` : les sources. Après une modification : `node build.mjs`. `node apercu.mjs` crée l'aperçu hors ligne.

## Scène 3D
`src/scene.js` (three 0.170) et Lenis 1.1 sont déjà compilés dans `src/*.bundle.js`. Pour modifier la 3D : `npm i three@0.170 esbuild`, puis `npx esbuild src/scene.js --bundle --minify --format=iife --outfile=src/scene.bundle.js` et `node build.mjs`.

## Publier sur Netlify
**Par glisser-déposer** : dans le projet Netlify actuel, onglet Deploys, déposer le dossier `site`.
**Par Git** : remplacer le contenu du dépôt par ce dossier. `netlify.toml` contient déjà la commande et le dossier de publication. Désactiver le plugin Next.js s'il est installé sur le projet.

Les formulaires `contact-form` et `bon-de-depot` gardent leurs noms et leurs champs. Les champs `appareil` et `panne` sont nouveaux dans `contact-form`.
Après publication, envoyer un devis d'essai et vérifier qu'il arrive par e-mail.

## Version légère (connexion lente)

Quand le navigateur signale une connexion lente (2G, 3G, moins de 1,5 Mbit/s) ou le mode économie de données, la 3D n'est pas téléchargée : des images fixes la remplacent. Si le débit est inconnu (Safari, Firefox), le site bascule après 4 secondes d'attente de la 3D.
Pour voir cette version à la demande, ajoutez `#leger` à l'adresse, par exemple `https://resetlab.fr/#leger`, puis rechargez la page.
