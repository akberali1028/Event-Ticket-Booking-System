import { ConflictException, Injectable, NotImplementedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { hash } from 'bcryptjs';
import { Prisma } from '../generated/prisma/client.js';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(dto:RegisterDto){
    const hashedPassword = await hash(dto.password, 10);

    try {
        return await this.prisma.user.create({
            data: { name: dto.name, email: dto.email, password: hashedPassword},
            omit: {password:true},
        });
    } catch (error){
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'){
            throw new ConflictException('Email is already registered');
        }
        throw error;
        }
    }
}
