import { IsEmail, IsString, MinLength, minLength } from 'class-validator';

export class RegisterDto {
  @IsString() name!: string;
  @IsEmail() email!: string;
  @IsString() @MinLength(8) password!: string;
}