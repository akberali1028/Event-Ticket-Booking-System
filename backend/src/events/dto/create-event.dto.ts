import { IsDateString, IsEnum, IsInt, IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';
import { Category } from '../../generated/prisma/client.js';

export class CreateEventDto {
  @IsString() @IsNotEmpty() code!: string;
  @IsString() @IsNotEmpty() name!: string;
  @IsString() @IsNotEmpty() venue!: string;
  @IsEnum(Category) category!: Category;
  @IsDateString() dateTime!: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) ticketPrice!: number;
  @IsInt() @Min(0) seatsAvailable!: number;
}
