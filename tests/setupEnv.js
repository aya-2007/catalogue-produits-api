require('dotenv').config({ quiet: true });

process.env.NODE_ENV = 'test';

process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_secret';

process.env.JWT_EXPIRES = '15m';

process.env.CLIENT_URL = 'http://localhost:5173';

process.env.MONGO_URI =
  process.env.MONGO_URI_TEST ||
  'mongodb://127.0.0.1:27017/catalogue_test';

if (!/test/i.test(process.env.MONGO_URI.split('?')[0])) {
  throw new Error(
    'MONGO_URI_TEST doit désigner une base dont le nom contient "test"'
  );
}
process.env.JWT_REFRESH_SECRET = 'refresh_secret_uniquement_pour_tests';
process.env.JWT_REFRESH_EXPIRES = '7d';