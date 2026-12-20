import { config } from '../config/env.js';

export const tokenCookie = {
  httpOnly: true,
  // The production UI (workers.dev) and API (onrender.com) are cross-site.
  // Lax cookies are omitted from fetch/XHR requests in that deployment.
  sameSite: config.nodeEnv === 'production' ? 'none' : 'lax',
  secure: config.nodeEnv === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};
