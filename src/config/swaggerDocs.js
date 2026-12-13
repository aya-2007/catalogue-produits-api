/**
 * @openapi
 * /health:
 *   get:
 *     tags: [Health]
 *     summary: Vérifier l'état du serveur
 *     responses:
 *       200:
 *         description: Serveur opérationnel
 *
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Créer un compte client
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nom, email, password]
 *             properties:
 *               nom:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 8
 *     responses:
 *       201:
 *         description: Compte créé
 *       400:
 *         description: Données invalides
 *       409:
 *         description: Email déjà utilisé
 *
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Se connecter
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Connexion réussie avec jeton JWT
 *       401:
 *         description: Identifiants incorrects
 *       429:
 *         description: Trop de tentatives
 *
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Afficher le profil connecté
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profil utilisateur
 *       401:
 *         description: Authentification requise
 *
 * /products:
 *   get:
 *     tags: [Products]
 *     summary: Lister les produits
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [price, -price, rating]
 *     responses:
 *       200:
 *         description: Liste des produits
 *   post:
 *     tags: [Products]
 *     summary: Ajouter un produit (Admin)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, category, price]
 *             properties:
 *               title:
 *                 type: string
 *               category:
 *                 type: string
 *               price:
 *                 type: number
 *               stock:
 *                 type: integer
 *               description:
 *                 type: string
 *               thumbnail:
 *                 type: string
 *     responses:
 *       201:
 *         description: Produit créé
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Authentification requise
 *       403:
 *         description: Accès interdit
 *
 * /products/categories:
 *   get:
 *     tags: [Products]
 *     summary: Lister les catégories
 *     responses:
 *       200:
 *         description: Liste des catégories
 *
 * /products/{id}:
 *   parameters:
 *     - in: path
 *       name: id
 *       required: true
 *       schema:
 *         type: string
 *   get:
 *     tags: [Products]
 *     summary: Consulter un produit
 *     responses:
 *       200:
 *         description: Produit trouvé
 *       400:
 *         description: Identifiant invalide
 *       404:
 *         description: Produit introuvable
 *   put:
 *     tags: [Products]
 *     summary: Modifier un produit (Admin)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               category:
 *                 type: string
 *               price:
 *                 type: number
 *               stock:
 *                 type: integer
 *               description:
 *                 type: string
 *               thumbnail:
 *                 type: string
 *     responses:
 *       200:
 *         description: Produit modifié
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Authentification requise
 *       403:
 *         description: Accès interdit
 *       404:
 *         description: Produit introuvable
 *   delete:
 *     tags: [Products]
 *     summary: Supprimer un produit (Admin)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       204:
 *         description: Produit supprimé
 *       400:
 *         description: Identifiant invalide
 *       401:
 *         description: Authentification requise
 *       403:
 *         description: Accès interdit
 *       404:
 *         description: Produit introuvable
 *
 * /orders:
 *   get:
 *     tags: [Orders]
 *     summary: Consulter les commandes
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des commandes
 *       401:
 *         description: Authentification requise
 *   post:
 *     tags: [Orders]
 *     summary: Créer une commande
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [items]
 *             properties:
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   required: [productId, quantity]
 *                   properties:
 *                     productId:
 *                       type: string
 *                     quantity:
 *                       type: integer
 *                       minimum: 1
 *                       maximum: 100
 *     responses:
 *       201:
 *         description: Commande créée
 *       400:
 *         description: Données invalides ou stock insuffisant
 *       401:
 *         description: Authentification requise
 *       404:
 *         description: Produit introuvable
 *
 * /orders/{id}:
 *   get:
 *     tags: [Orders]
 *     summary: Consulter une commande
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Commande trouvée
 *       400:
 *         description: Identifiant invalide
 *       401:
 *         description: Authentification requise
 *       403:
 *         description: Accès interdit
 *       404:
 *         description: Commande introuvable
 *
 * /users:
 *   get:
 *     tags: [Users]
 *     summary: Lister les utilisateurs (Admin)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des utilisateurs
 *       401:
 *         description: Authentification requise
 *       403:
 *         description: Accès interdit
 */
/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Renouveler l'access token
 *     description: Utilise le refresh token stocké dans un cookie HttpOnly.
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Nouveau token généré
 *       401:
 *         description: Refresh token absent, expiré ou révoqué
 *       429:
 *         description: Trop de demandes de renouvellement
 *
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Déconnecter un utilisateur
 *     description: Révoque le refresh token et supprime le cookie.
 *     responses:
 *       200:
 *         description: Déconnexion réussie
 */