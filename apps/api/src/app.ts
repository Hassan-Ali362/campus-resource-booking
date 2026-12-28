import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { config } from './config';
import { correlation, CORRELATION_HEADER } from './middleware/correlation';
import { errorHandler, unknownRoute } from './middleware/error-handler';
import { authRoutes } from './routes/auth';
import { eventRoutes } from './routes/events';
import { healthRoutes } from './routes/health';
import { reservationRoutes } from './routes/reservations';
import { userRoutes } from './routes/users';

export function createApp(): Express {
  const app = express();
  app.set('trust proxy', 1); // one hosting proxy in front

  app.use(correlation);
  app.use(helmet());
  app.use(cors({ origin: config.CORS_ORIGINS, exposedHeaders: [CORRELATION_HEADER, 'x-cache'] }));
  app.use(express.json({ limit: '32kb' }));

  app.use('/api/health', healthRoutes);
  app.use('/api/v1/auth', authRoutes());
  app.use('/api/v1/resources', eventRoutes);
  app.use('/api/v1/bookings', reservationRoutes);
  app.use('/api/v1/users', userRoutes);

  app.use(unknownRoute);
  app.use(errorHandler);
  return app;
}
