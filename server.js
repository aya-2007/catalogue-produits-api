require('dotenv').config({ quiet: true });
const app = require('./app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 3000;

(async () => {
  await connectDB(); // arrête le processus si la base est inaccessible
  app.listen(PORT, () => console.log(`API démarrée sur http://localhost:${PORT}/api/v1`));
})();