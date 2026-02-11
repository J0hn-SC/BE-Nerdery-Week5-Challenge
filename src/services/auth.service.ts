import { plainToInstance } from 'class-transformer';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { Prisma } from '@prisma/client';

import prisma from '../prisma';

import { SignUpDto } from '../dtos/auth/requests/signup.dto';
import { SignInDto } from '../dtos/auth/requests/signin.dto';

import { UserDto } from '../dtos/auth/responses/user.dto';
import { AuthResponseDto } from '../dtos/auth/responses/auth-response.dto';

import { generateAccessToken, generateRefreshToken } from '../utils/token';

import { ConflictError } from '../errors/errors.error';
import { UnauthorizedError } from '../errors/errors.error';
import { BadRequestError } from '../errors/errors.error';
import { NotFoundError } from '../errors/errors.error';

export class AuthService {

  static async signup(body: SignUpDto): Promise<UserDto> {
    try {
      const hashedPassword = await bcrypt.hash(body.password, 10);

      const user = await prisma.user.create({
        data: {
          email: body.email,
          name: body.name,
          password: hashedPassword,
          role: body.role,
        },
      });

      return plainToInstance(UserDto, user, {
        excludeExtraneousValues: true,
      });

    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictError('User with this email already exists');
      }

      throw error;
    }
  }

  static async signin(body: SignInDto): Promise<AuthResponseDto> {
    const user = await prisma.user.findUnique({
      where: { email: body.email },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      body.password,
      user.password
    );

    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const accessToken = generateAccessToken({
      sub: user.id,
      role: user.role,
    });

    const { rawToken, hashedToken } = generateRefreshToken();

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await prisma.refreshToken.create({
      data: {
        token: hashedToken,
        userId: user.id,
        expiresAt,
      },
    });

    return plainToInstance(AuthResponseDto, {
      accessToken,
      refreshToken: rawToken,
      expiresIn: 900,
      user: plainToInstance(UserDto, user, {
        excludeExtraneousValues: true,
      }),
    });
  }

  static async refresh(refreshToken: string): Promise<AuthResponseDto> {
    const hashedToken = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    const storedToken = await prisma.refreshToken.findFirst({
      where: {
        token: hashedToken,
        revoked: false,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });

    if (!storedToken) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revoked: true },
    });

    const accessToken = generateAccessToken({
      sub: storedToken.user.id,
      role: storedToken.user.role,
    });

    const { rawToken, hashedToken: newHashedToken } =
      generateRefreshToken();

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await prisma.refreshToken.create({
      data: {
        token: newHashedToken,
        userId: storedToken.user.id,
        expiresAt,
      },
    });

    return plainToInstance(AuthResponseDto, {
      accessToken,
      refreshToken: rawToken,
      expiresIn: 900,
      user: plainToInstance(UserDto, storedToken.user, {
        excludeExtraneousValues: true,
      }),
    });
  }

  static async signout(refreshToken: string): Promise<void> {
    const hashedToken = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    await prisma.refreshToken.updateMany({
      where: {
        token: hashedToken,
        revoked: false,
      },
      data: { revoked: true },
    });
  }

  static async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return {
        message: 'If the email exists, a recovery token was generated',
      };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');

    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: hashedToken,
        resetPasswordExpiresAt: expiresAt,
      },
    });

    return {
      recoveryToken: rawToken,
      expiresAt,
    };
  }

  static async resetPassword(
    token: string,
    newPassword: string
  ) {
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: hashedToken,
        resetPasswordExpiresAt: { gt: new Date() },
      },
    });

    if (!user) {
      throw new BadRequestError('Invalid or expired reset token');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    try {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: user.id },
          data: {
            password: hashedPassword,
            resetPasswordToken: null,
            resetPasswordExpiresAt: null,
          },
        }),

        prisma.refreshToken.updateMany({
          where: {
            userId: user.id,
            revoked: false,
          },
          data: { revoked: true },
        }),
      ]);

    } catch (error) {
      throw new BadRequestError('Failed to reset password');
    }

    return { message: 'Password reset successfully' };
  }
}