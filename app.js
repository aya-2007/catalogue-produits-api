require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const statsRoutes = require('./src/routes/statsRoutes');
const sanitize = require('./src/middlewares/sanitize');

const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./src/config/swagger');

const authRoutes = require('./src/routes/authRoutes');
const productRoutes = require('./src/routes/productRoutes');
const userRoutes = require('./src/routes/userRoutes');
const orderRoutes = require('./src/routes/orderRoutes');

// Partie 3
const reviewRoutes = require('./src/routes/reviewRoutes');
const favoriteRoutes = require('./src/routes/favoriteRoutes');

const logger = require('./src/middlewares/logger');
const notFound = require('./src/middlewares/notFound');
const { errorHandler } = require('./src/middlewares/errorHandler');

const app = express();

const allowedOrigins = (
  process.env.CLIENT_URL || 'http://localhost:5173'
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// Securite
app.use(helmet());

app.use(logger);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Middlewares
app.use(express.json({ limit: '10kb' }));
app.use(sanitize);
app.use(cookieParser());
// Health
app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'OK' });
});

// Routes Partie 3
app.use('/api/v1', reviewRoutes);
app.use('/api/v1/users', favoriteRoutes);

// Routes Partie 2
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/orders', orderRoutes);

// Documentation Swagger
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec)
);
app.use('/api/v1/stats', statsRoutes);
// Gestion des erreurs
app.use(notFound);
app.use(errorHandler);

module.exports = app;