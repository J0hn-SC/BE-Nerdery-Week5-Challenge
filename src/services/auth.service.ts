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

    const payload = {
      sub: user.id,
      role: user.role,
    };

    const accessToken = jwt.sign(
      payload,
      process.env.JWT_SECRET as string,
      { expiresIn: (process.env.JWT_EXPIRES_IN || '1h') as jwt.SignOptions['expiresIn'] }
    );

    return plainToInstance(AuthResponseDto, {
      accessToken,
      expiresIn: process.env.JWT_EXPIRES_IN || '1h',
      user: plainToInstance(UserDto, user, {
        excludeExtraneousValues: true
      })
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

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpiresAt: null,
      },
    });

    return { message: 'Password reset successfully' };
  }

}
