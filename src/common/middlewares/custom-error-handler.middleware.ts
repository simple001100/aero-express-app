import {
  Middleware,
  ExpressErrorMiddlewareInterface,
  BadRequestError,
  NotFoundError,
  UnauthorizedError,
  HttpError,
} from 'routing-controllers';
import { Service } from 'typedi';
import { ValidationError } from 'class-validator';

@Middleware({ type: 'after' })
@Service()
export class CustomErrorHandler implements ExpressErrorMiddlewareInterface {
  error(error: Error, request: any, response: any, next: (err: any) => any) {
    if (response.headersSent) {
      return next(error);
    }

    let status = 500;
    let message =
      error.message || (error as any).data || 'Internal server error';
    let errors: any = undefined;

    if (error instanceof BadRequestError) {
      status = 400;
      const validationErrors = (error as any).errors;
      if (Array.isArray(validationErrors) && validationErrors.length > 0) {
        errors = validationErrors.map((err: ValidationError) => {
          const constraints = err.constraints || {};
          const constraintMessages = Object.values(constraints);
          return {
            property: err.property,
            value: err.value,
            message: constraintMessages[0] || 'Validation failed',
          };
        });
        message = 'Validation failed';
      }
    } else if (error instanceof UnauthorizedError) {
      status = 401;
    } else if (error instanceof NotFoundError) {
      status = 404;
    } else if (error instanceof HttpError) {
      status = error.httpCode;
    } else if ((error as any).httpCode) {
      status = (error as any).httpCode;
    }

    response.status(status);

    console.error(error.message || (error as any).data || error);

    const responseBody: any = {
      error: true,
      message,
    };

    if (errors) {
      responseBody.errors = errors;
    }

    response.json(responseBody);
  }
}
