import { authControllers } from './modules/use-cases/auth';
import { fileControllers } from './modules/use-cases/file';

export const controllers = [...authControllers, ...fileControllers];
