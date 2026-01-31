import { SignUpDto } from '../dtos/auth/requests/signup.dto';
import { plainToInstance } from 'class-transformer';
import { UserDto } from '../dtos/auth/responses/user.dto';
import { Conflict, Unauthorized } from 'http-errors'
import bcrypt from 'bcrypt'
import prisma  from '../prisma';
import jwt from 'jsonwebtoken'
import crypto from 'crypto';
import { SignInDto } from '../dtos/auth/requests/signin.dto';
import { AuthResponseDto } from '../dtos/auth/responses/auth-response.dto';
import { generateAccessToken, generateRefreshToken } from '../utils/token';

export class AuthService {

  //it's not correct to return UserDto becausse it has a column password
  static async signup(body: SignUpDto): Promise<UserDto> {
    const exists = await prisma.user.findUnique({ where: { email: body.email } });

    if (exists) {
      throw new Conflict('User with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(body.password, 10)

    const user = await prisma.user.create({ data: {
        email: body.email,
        name: body.name,
        password: hashedPassword,
        role: body.role
      } 
    });

    return plainToInstance(UserDto, user, {
      excludeExtraneousValues: true,
    });
  }


  static async signin(body: SignInDto): Promise<AuthResponseDto> {
    const user = await prisma.user.findUnique({
      where: { email: body.email }
    });
    
    if (!user) {
      throw new Unauthorized('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      body.password,
      user.password
    );

    if (!isPasswordValid) {
      throw new Unauthorized('Invalid credentials');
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
        excludeExtraneousValues: true
      })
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
        expiresAt: {
          gt: new Date(),
        },
      },
      include: {
        user: true,
      },
    });

    if (!storedToken) {
      throw new Unauthorized('Invalid or expired refresh token');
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
      data: {
        revoked: true,
      },
    });
  }


  static async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return { message: 'If the email exists, a recovery token was generated' };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    // const hashedToken = await bcrypt.hash(rawToken, 10);
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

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

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: hashedToken,
        resetPasswordExpiresAt: {
          gt: new Date(),
        },
      },
    });

    if (!user) {
      throw new Error('Invalid or expired token');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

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
        data: {
          revoked: true,
        },
      }),
    ]);

    return { message: 'Password reset successfully' };
  }

}
