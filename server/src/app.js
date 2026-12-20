import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import api from './routes/api.js';
import { config } from './config/env.js';
import { errorHandler } from './middleware/errors.js';

const app = express();
app.use(helmet());
app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(
  '/api/auth',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 50,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
  }),
);
app.get('/', (_req, res) => res.send('Frigga Cloud API is running.'));
app.use('/api', api);
app.use((_req, _res, next) => next(Object.assign(new Error('Route not found.'), { status: 404 })));
app.use(errorHandler);

export default app;
