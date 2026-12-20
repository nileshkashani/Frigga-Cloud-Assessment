import 'dotenv/config';

const required = ['MONGODB_URI', 'JWT_SECRET'];
for (const key of required) {
  if (!process.env[key] && process.env.NODE_ENV !== 'test') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}
if (process.env.NODE_ENV !== 'test' && process.env.JWT_SECRET?.length < 32) {
  throw new Error('JWT_SECRET must contain at least 32 characters.');
}

export const config = {
  port: Number(process.env.PORT || 4000),
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET || 'test-secret-at-least-32-characters',
  clientUrl: process.env.CLIENT_URL || 'https://frigga-cloud-assessment.nileshkashani45.workers.dev',
  nodeEnv: process.env.NODE_ENV || 'development',
};
