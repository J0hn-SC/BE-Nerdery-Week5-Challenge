import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Unauthorized } from 'http-errors';

export interface AuthPayload {
  sub: number;
  role: string;
  iat: number;
  exp: number;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthPayload;
  }
}

export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new Unauthorized('Missing Authorization header');
  }

  const [type, token] = authHeader.split(' ');

  if (type !== 'Bearer' || !token) {
    throw new Unauthorized('Invalid Authorization format');
  }

  try {
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET as string
    ) as unknown as AuthPayload;

    if (!payload.sub || !payload.role) {
      throw new Unauthorized('Invalid token payload');
    }

    (req as any).user = payload;
    next();
  } catch {
    throw new Unauthorized('Invalid or expired token');
  }
}