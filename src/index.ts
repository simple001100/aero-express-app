import express, { Express } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import 'reflect-metadata';
import Container from 'typedi';
import { useContainer, useExpressServer } from 'routing-controllers';
import * as dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import { CustomErrorHandler } from './common/middlewares/custom-error-handler.middleware';
import { controllers } from './controllers';
import { initDatabase, sequelize } from './config/database';
import { initModels } from './modules/database/models';
import { swaggerSpec } from './swagger';
import { authMiddlewareForRoute } from './common/middlewares/auth-for-route.middleware';
import { downloadFileHandler } from './modules/use-cases/file';

dotenv.config();

const app: Express = express();
const port = process.env.PORT || 8000;

app.use(
  cors({
    origin: '*',
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.get('/api/file/download/:id', authMiddlewareForRoute, downloadFileHandler);

useContainer(Container);
useExpressServer(app, {
  routePrefix: '/api',
  middlewares: [CustomErrorHandler],
  controllers,
  defaultErrorHandler: false,
  validation: true,
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

async function bootstrap() {
  await initDatabase();
  initModels();
  await sequelize.sync();

  app.listen(port, () => {
    console.log(`Server is running at port:${port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to bootstrap application', err);
  process.exit(1);
});
