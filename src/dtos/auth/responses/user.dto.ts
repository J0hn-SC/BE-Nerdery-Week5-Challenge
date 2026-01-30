import { Exclude, Expose } from 'class-transformer'

@Exclude()
export class UserDto {
  @Expose()
  readonly id!: string

  @Expose()
  readonly name!: string

  @Expose()
  readonly email!: string

  @Expose()
  readonly role!: string

  // it's not correcto to expose the password
  // @Expose()
  // readonly password!: string
}