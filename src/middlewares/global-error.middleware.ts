import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/app.error';
import { ValidationError } from 'class-validator';

export function globalErrorHandler(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (Array.isArray(error) && error[0] instanceof ValidationError) {
    return res.status(400).json({
      success: false,
      error: {
        type: 'ValidationError',
        message: 'Validation failed',
        details: error.map(err => ({
          property: err.property,
          constraints: err.constraints,
        })),
      },
    });
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      error: {
        type: error.constructor.name,
        message: error.message,
      },
    });
  }

  if (error && typeof error === 'object' && 'status' in error) {
    const err = error as any;
    return res.status(err.status || 500).json({
      success: false,
      error: {
        type: err.name || 'HttpError',
        message: err.message || 'Internal Server Error',
      },
    });
  }


  return res.status(500).json({
    success: false,
    error: {
      type: 'InternalServerError',
      message: 'Something went wrong',
    },
  });
}