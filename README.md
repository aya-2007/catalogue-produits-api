# API Catalogue de Produits — Parties 2 et 3

API REST sécurisée pour la gestion d'un catalogue de produits, des utilisateurs, des commandes, des avis et des favoris.

## Technologies utilisées

- Node.js et Express 5
- MongoDB et Mongoose
- JWT et bcrypt
- Jest et Supertest
- Swagger / OpenAPI
- Node Cache

## Installation et démarrage

```powershell
npm install
Copy-Item .env.example .env
```

Configurer les variables d'environnement avant de démarrer l'application.

MongoDB doit être démarré avec un Replica Set nommé `rs0` et une authentification activée.

Créer deux bases distinctes :

- `catalogue` : base de développement.
- `catalogue_test` : base réservée aux tests.

Créer un utilisateur MongoDB avec le rôle `readWrite` sur chaque base, puis configurer les URI correspondantes dans `.env`.

```powershell
npm run seed
npm run dev
```

- API : http://localhost:3000/api/v1
- Vérification : http://localhost:3000/api/v1/health
- Documentation Swagger : http://localhost:3000/api-docs

## Fonctionnalités

- Inscription et connexion des utilisateurs.
- Authentification JWT avec Refresh Token.
- Gestion des rôles admin et user.
- Gestion des produits et des commandes.
- Recherche, pagination, tri et filtres avancés.
- Gestion des avis et calcul de la note moyenne.
- Gestion des favoris.
- Statistiques avec les agrégations MongoDB.
- Transactions pour la création des commandes.
- Recherche plein texte.
- Suppression logique (Soft Delete).
- Cache des statistiques.

## Endpoints

Préfixe : `/api/v1`

| Méthode | Route | Accès |
|---|---|---|
| GET | /health | Public |
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| POST | /auth/refresh | Refresh Token |
| POST | /auth/logout | Déconnexion |
| GET | /auth/me | Connecté |
| GET | /products | Public |
| GET | /products/categories | Public |
| GET | /products/:id | Public |
| POST | /products | Admin |
| PUT | /products/:id | Admin |
| DELETE | /products/:id | Admin |
| GET | /products/:id/reviews | Public |
| POST | /products/:id/reviews | Connecté |
| DELETE | /reviews/:id | Propriétaire ou admin |
| GET | /users/me/favorites | Connecté |
| POST | /users/me/favorites/:productId | Connecté |
| DELETE | /users/me/favorites/:productId | Connecté |
| POST | /orders | Connecté |
| GET | /orders | Connecté |
| GET | /orders/:id | Propriétaire ou admin |
| GET | /users | Admin |
| GET | /stats/top-customers | Admin |
| GET | /stats/sales-by-category | Admin |
| GET | /stats/monthly-revenue | Admin |

## Recherche et filtres

Paramètres disponibles :

- `page` et `limit` : pagination.
- `q` : recherche.
- `category` : catégorie.
- `minPrice` et `maxPrice` : intervalle de prix.
- `inStock` : disponibilité.
- `sort` : tri.
- `searchMode=text` : recherche plein texte.

Exemple :

```text
GET /api/v1/products?q=mascara&searchMode=text&maxPrice=100&inStock=true
```

Les avis utilisent une pagination par curseur avec `nextCursor`.

## Optimisation des performances

### Index MongoDB

Un benchmark sur 50 000 produits a été réalisé avec un index composé sur la catégorie et le prix.

| Indicateur | Sans index | Avec index |
|---|---:|---:|
| Documents examinés | 50 000 | 3 539 |
| Temps d'exécution | 99 ms | 18 ms |

La réduction du temps observée est de 