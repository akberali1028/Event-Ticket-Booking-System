import { IsDateString, IsEnum, IsNumberString, IsOptional, IsString } from 'class-validator';
import { Category } from '../../generated/prisma/client.js';

/** Query-string filters, so numbers and dates arrive as strings. */
export class SearchEventsDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() venue?: string;
  @IsOptional() @IsEnum(Category) category?: Category;
  @IsOptional() @IsDateString() from?: string;
  @IsOptional() @IsDateString() to?: string;
  @IsOptional() @IsNumberString() minPrice?: string;
  @IsOptional() @IsNumberString() maxPrice?: string;
}
