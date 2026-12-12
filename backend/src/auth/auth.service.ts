import { Injectable, NotImplementedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { hash } from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(dto:RegisterDto){
    const hashedPassword = await hash(dto.password, 10);

    return this.prisma.user.create({
        data: { name: dto.name, email: dto.email, password: hashedPassword},
        omit: {password:true},
    });
    }
}
