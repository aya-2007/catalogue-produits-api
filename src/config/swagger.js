const swaggerJsdoc = require('swagger-jsdoc');
const path = require('path');

const options = {
  definition: {
    openapi: '3.0.0',

    info: {
      title: 'Catalogue Produits API',
      version: '1.0.0',
      description:
        'API REST de gestion des produits, utilisateurs et commandes.'
    },

    servers: [
      {
        url: 'http://localhost:3000/api/v1',
        description: 'Serveur local'
      }
    ],

   components: {
  securitySchemes: {
    bearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT'
    },
    cookieAuth: {
      type: 'apiKey',
      in: 'cookie',
      name: 'refreshToken'
    }
  }
},

    tags: [
      { name: 'Health', description: 'Etat du serveur' },
      { name: 'Auth', description: 'Authentification' },
      { name: 'Products', description: 'Gestion des produits' },
      { name: 'Orders', description: 'Gestion des commandes' },
      { name: 'Users', description: 'Gestion des utilisateurs' }
    ]
  },

  apis: [
  path.join(__dirname, 'swaggerDocs.js').replace(/\\/g, '/')
]
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;