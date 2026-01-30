import { IsEmail, IsString, MinLength, IsIn } from 'class-validator';

export class SignUpDto {
	@IsEmail()
	readonly email!: string;

	@IsString()
	@MinLength(2)
	readonly name!: string;

	@IsIn(['USER', 'ADMIN'])
  	role!: 'USER' | 'ADMIN';

	@IsString()
	@MinLength(8)
	readonly password!: string;
}
