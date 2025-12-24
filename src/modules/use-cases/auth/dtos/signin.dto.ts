import { IsString, Matches, MinLength } from 'class-validator';

export class SignBodyDto {
  @IsString({ message: 'id должен быть строкой' })
  @Matches(
    /^([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|\+?[0-9]\d{9,14})$/,
    {
      message:
        'id должен быть номером телефона (от 10 до 15 цифр, может начинаться с +) или email адресом',
    },
  )
  id!: string;

  @IsString({ message: 'password должен быть строкой' })
  @MinLength(1, { message: 'password не может быть пустым' })
  password!: string;
}
