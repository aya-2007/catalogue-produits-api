# API Catalogue Produits (Partie 2)

Node.js - Express 5 - MongoDB/Mongoose
JWT - bcrypt - Jest/Supertest

## Installation

```powershell
npm install
Copy-Item .env.example .env
npm run seed
npm run dev
```

Configurer les variables dans le fichier .env.
MongoDB doit être démarré.

URL : http://localhost:3000/api/v1/health

## Tests

```powershell
npm test
npm run coverage
```

Les tests utilisent une base MongoDB distincte :
MONGO_URI_TEST.

## Résultats des tests

- Test Suites : 3/3 réussies
- Tests : 25/25 réussis
- Statements : 87.86 %
- Branches : 78.21 %
- Functions : 88.88 %
- Lines : 89 %

Rapport : coverage/lcov-report/index.html

## Endpoints

Préfixe : /api/v1

| Méthode | URL | Accès |
|---|---|---|
| GET | /health | Public |
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| GET | /auth/me | Connecté |
| GET | /products | Public |
| GET | /products/categories | Public |
| GET | /products/:id | Public |
| POST | /products | Admin |
| PUT | /products/:id | Admin |
| DELETE | /products/:id | Admin |
| POST | /orders | Connecté |
| GET | /orders | Connecté |
| GET | /orders/:id | Propriétaire ou admin |
| GET | /users | Admin |

## Sécurité

- Authentification JWT
- Hachage des mots de passe avec bcrypt
- Autorisation RBAC
- Helmet et CORS
- Validation des données
- Rate limiting

Le rôle admin est attribué via le seed.