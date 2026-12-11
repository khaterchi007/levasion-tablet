# levasion-tablet

Application **Android / iOS** (Expo SDK 58, React Native) pour les serveurs du bar L'Évasion :

- connexion **Google** (SSO) — seuls les emails listés dans `ADMIN_EMAILS` côté API sont acceptés ;
- réception des commandes **en temps réel** (Socket.IO) avec **son + vibration** ;
- colonnes *Nouvelles* / *En cours*, boutons *Prendre en charge* → *Servie* / *Annuler* ;
- onglet *Disponibilités* : marquer un article **épuisé** (il disparaît instantanément du site client) ;
- onglet *Back-office* (**administrateurs uniquement**) : gérer la carte (catégories, articles, noms, prix,
  suppression) et l'équipe (qui peut se connecter, rôle serveur ou administrateur) ;
- l'écran ne se met pas en veille tant que l'app est ouverte.

> ⚠️ Google Sign-In utilise du code natif : l'app ne fonctionne **pas dans Expo Go**.
> Il faut un *development build* ou un APK (voir ci-dessous).

## Configuration

| Variable | Où | Valeur |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | [`eas.json`](eas.json) → `build.base.env` | `https://levasion-bar.com` |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | **variable EAS** (expo.dev) | ID client OAuth **Web** (Google Cloud) — l'audience de l'ID token vérifiée par l'API |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | variable EAS (à créer si besoin) | ID client OAuth **iOS** (seulement si vous visez l'iPad) |

### Variables EAS

Les identifiants Google sont stockés chez Expo (expo.dev → projet → **Environment variables**),
dans les environnements `development`, `preview` et `production`. Chaque profil de `eas.json` est
relié à l'environnement du même nom (`"environment": "preview"`…) : le build EAS les lit directement,
qu'il soit lancé depuis votre PC ou depuis GitHub Actions (seul le secret GitHub `EXPO_TOKEN` est requis).

```bash
npx eas-cli env:list --environment preview          # voir les valeurs
npx eas-cli env:create --name EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID --value "<id>.apps.googleusercontent.com" \
  --environment development --environment preview --environment production --visibility plaintext
npx eas-cli env:update --variable-name EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID   # modifier une valeur
```

> Ne remettez pas ces variables dans `eas.json` : une valeur dans `env` y est prioritaire sur la variable EAS.
> Ce ne sont pas des secrets (elles sont lisibles dans l'APK) : visibilité `plaintext`.

### En local

```bash
npm run env:pull     # = eas env:pull --environment development → écrit .env.local (ignoré par git)
```

Expo charge `.env.local` automatiquement (`npm start`, `npx expo start`, `npx expo config`).
Une variable déjà définie dans le shell reste prioritaire, par ex. pour viser une API locale :
`EXPO_PUBLIC_API_URL=http://192.168.1.23:3000 npm start`.

Avec l'environnement Docker de développement (`levasion-deploy/dev.sh`), l'ID est repris de ce
`.env.local` par l'app **et** par l'API locale (audience vérifiée) : pas besoin de le recopier dans
`levasion-deploy/.env.dev`. Relancez `npm run env:pull` si la variable change sur expo.dev.

Identifiants d'application : `com.levasionbar.staff` (Android `package` et iOS `bundleIdentifier`, dans `app.config.ts`).

## Premier build (une seule fois, en local)

```bash
npm install
npx eas-cli login              # compte gratuit expo.dev
npx eas-cli init               # crée le projet EAS et affiche son projectId
# → copier ce projectId dans app.config.ts (extra.eas.projectId), puis commiter
npx eas-cli build -p android --profile preview
```

Lors de ce premier build, EAS **génère la clé de signature Android** et la conserve.
Récupérez ensuite son empreinte SHA-1 :

```bash
npx eas-cli credentials -p android     # → "SHA1 Fingerprint"
```

et déclarez-la dans Google Cloud (client OAuth de type **Android**, package `com.levasionbar.staff`).
Sans cette étape, la connexion Google échoue avec `DEVELOPER_ERROR`.

Installation sur la tablette : ouvrez le lien de l'APK donné par EAS (ou scannez son QR code) sur la tablette,
autorisez « sources inconnues ».

## Builds suivants via GitHub Actions

1. Créez un jeton : expo.dev → *Account settings* → *Access tokens*.
2. Dans le dépôt GitHub : *Settings → Secrets and variables → Actions* → `EXPO_TOKEN`.
3. *Actions → Build tablette (EAS) → Run workflow* (ou poussez un tag `v1.0.1`).

| Workflow | Déclencheur | Rôle |
|---|---|---|
| `ci.yml` | push / PR | `tsc` + `expo-doctor` |
| `eas-build.yml` | manuel / tag `v*` | build APK (preview) ou AAB/IPA (production) sur EAS |

L'offre gratuite d'EAS inclut un quota mensuel de builds, largement suffisant ici.

### iPad

Un compte **Apple Developer** (99 €/an) est obligatoire pour installer une app hors App Store.
`npx eas-cli build -p ios --profile preview` puis enregistrez l'iPad (`eas device:create`), ou passez par TestFlight.

## Développement

```bash
npx eas-cli build -p android --profile development   # une fois : "dev client" à installer sur la tablette
npm start                                             # puis ouvrir l'app dev client
```

Variables locales : voir [Configuration → En local](#en-local) (`npm run env:pull`).
Pour pointer sur une API locale : `EXPO_PUBLIC_API_URL=http://192.168.1.23:3000 npm start`.
