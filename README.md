# MOLAABI V2

Boutique en ligne MOLAABI (parfums, encens, coffrets) : une API Node/Express adossée à Supabase et une interface React/Vite/TypeScript.

## Structure

```
backend/   API Express (JavaScript, ESM), migrations SQL Supabase, scripts de test
frontend/  Application React 19 + Vite + Tailwind, build « single file »
```

## Prérequis

- Node.js 22 ou plus récent (CI : Node 22).
- Un projet Supabase (URL + clé service_role pour le backend).
- Aucun prestataire de paiement n'est branché : les commandes sont enregistrées, pas encaissées en ligne.

## Installation

### Backend

```bash
cd backend
npm ci
cp .env.example .env   # puis renseigner les valeurs
npm run dev           # http://localhost:4000 (watch)
```

### Frontend

```bash
cd frontend
npm ci
cp .env.example .env  # VITE_API_URL ; laisser vide en dev (proxy Vite)
npm run dev           # http://localhost:5173
```

En développement, le proxy Vite redirige `/api` vers `http://localhost:4000`. En production, `VITE_API_URL` **doit** pointer vers l'API déployée : sans elle, les appels partent vers l'origine du site statique et échouent.

## Tests et contrôles

```bash
cd backend && npm test          # tests comportementaux à faux PostgREST (aucune base requise)
cd backend && npm run test:syntax
cd frontend && npm run typecheck
cd frontend && npm run build     # tsc --noEmit + vite build
```

Il n'y a pas encore de tests frontend automatisés ni de linter configuré (voir la section « Limites connues »).

## Variables d'environnement

### Backend (`backend/.env`)

| Variable | Rôle |
|---|---|
| `PORT` | Port d'écoute (4000 par défaut) |
| `NODE_ENV` | `development` ou `production` |
| `CORS_ORIGIN` | Origine exacte du frontend autorisée (obligatoire en production) |
| `ADMIN_EMAIL` | E-mail du compte de secours |
| `ADMIN_PASSWORD_HASH` | Hash bcrypt du compte de secours (optionnel) |
| `JWT_SECRET` | Secret de signature, ≥ 32 caractères et entropie suffisante |
| `JWT_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | Durées des jetons (`15m`, `7d`, …) |
| `TRUST_PROXY` | `true` derrière un reverse proxy de confiance |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Projet Supabase (la clé contourne le RLS : backend uniquement) |
| `WHATSAPP_ALERT_PHONE` / `WHATSAPP_ALERT_APIKEY` | Notification CallMeBot (optionnelle) |

### Frontend (`frontend/.env`)

| Variable | Rôle |
|---|---|
| `VITE_API_URL` | Origine publique du backend, sans slash final |

## Base de données

Appliquer les migrations de `backend/supabase/migrations/` dans l'ordre chronologique sur le projet Supabase. Elles couvrent :

1. `revoked_tokens` (liste de révocation des JWT) ;
2. décrément de stock atomique ;
3. droits `service_role` et colonnes manquantes ;
4. correctifs d'intégrité et de sécurité (search_path, stock transactionnel) ;
5. idempotence des commandes ;
6. file d'attente des notifications WhatsApp.

Le schéma initial des tables `products`, `orders`, `order_items`, `settings` et `admin_users` n'est pas versionné dans ce dépôt : il faut le récupérer du projet Supabase.

**Vérification RLS obligatoire avant mise en production :** chaque table du schéma `public` doit avoir le RLS activé et aucune politique ouvrant `anon`/`authenticated`. La clé `service_role` ne doit jamais être exposée au frontend.

## Déploiement

- Backend : hébergeur Node (Render, Railway…), variables ci-dessus, `TRUST_PROXY=true` derrière le proxy.
- Frontend : hébergeur statique, `VITE_API_URL` défini **au moment du build**, rewrite SPA vers `index.html` (`frontend/public/_redirects` est au format Netlify ; adapter à l'hébergeur).
- Aligner `CORS_ORIGIN` sur l'origine exacte du frontend et le domaine public.
- Vérifier après déploiement : `GET /api/health`, `GET /api/health/ready`, chargement de la boutique et connexion admin.

## Sécurité

- Ne jamais committer de `.env` ni de secret : `.gitignore` ignore `.env*` sauf les fichiers d'exemple.
- Les secrets locaux doivent être stockés dans un coffre (et non dans un dossier synchronisé). En cas d'exposition : rotation immédiate de `JWT_SECRET`, de la clé Supabase et du mot de passe admin.
- L'accès admin repose sur un mot de passe unique : 2FA, journal d'audit et changement de mot de passe ne sont pas encore implémentés (recommandations d'audit).
- Les commandes chargées en administration sont conservées en `sessionStorage` (effacées à la fermeture de l'onglet), pas en `localStorage`.

## Limites connues

- Pas de tests frontend (Vitest/Playwright), pas de linter (ESLint/Prettier).
- Création de commande multi-étapes (commande, articles, stock, réponse d'idempotence) non transactionnelle.
- Pas de récupération d'une commande depuis un autre appareil : le reçu s'appuie sur le stockage de session du navigateur.
- Schéma de base et politiques RLS non versionnés.
