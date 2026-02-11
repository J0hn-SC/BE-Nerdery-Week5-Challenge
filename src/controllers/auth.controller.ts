import { Request, Response, NextFunction } from 'express';
import { plainToInstance } from 'class-transformer';
import { validateOrReject } from 'class-validator';

import { AuthService } from '../services/auth.service';

import { SignUpDto } from '../dtos/auth/requests/signup.dto';
import { SignInDto } from '../dtos/auth/requests/signin.dto';
import { ForgotPasswordDto } from '../dtos/auth/requests/forgot-password.dto';
import { ResetPasswordDto } from '../dtos/auth/requests/reset-password.dto';
import { RefreshTokenDto } from '../dtos/auth/requests/refresh-token.dto';
import { SignOutDto } from '../dtos/auth/requests/signout.dto';

export async function signup(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const dto = plainToInstance(SignUpDto, req.body);
    await validateOrReject(dto);

    const result = await AuthService.signup(dto);

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function signin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const dto = plainToInstance(SignInDto, req.body);
    await validateOrReject(dto);

    const result = await AuthService.signin(dto);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function refreshToken(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const dto = plainToInstance(RefreshTokenDto, req.body);
    await validateOrReject(dto);

    const result = await AuthService.refresh(dto.refreshToken);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function signout(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const dto = plainToInstance(SignOutDto, req.body);
    await validateOrReject(dto);

    await AuthService.signout(dto.refreshToken);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const dto = plainToInstance(ForgotPasswordDto, req.body);
    await validateOrReject(dto);

    const result = await AuthService.forgotPassword(dto.email);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const dto = plainToInstance(ResetPasswordDto, req.body);
    await validateOrReject(dto);

    const result = await AuthService.resetPassword(
      dto.token,
      dto.newPassword
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}