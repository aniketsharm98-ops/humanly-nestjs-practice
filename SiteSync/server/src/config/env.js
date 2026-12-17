const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

if (!env.jwtSecret && env.nodeEnv === 'production') {
  throw new Error('JWT_SECRET must be defined in production.');
}

if (!env.jwtSecret) {
  console.warn(
    '[SiteSync] Warning: JWT_SECRET is not set in server/.env. Using ephemeral dev fallback secret.'
  );
  env.jwtSecret = 'sitesync-dev-only-secret-change-in-env';
}

module.exports = env;
