import { ConflictException, Injectable, NotImplementedException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { compare, hash } from 'bcryptjs';
import { Prisma } from '../generated/prisma/client.js';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,         
  ) {}
  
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
    async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    const passwordMatches = await compare(dto.password, user!.password);
    if (!passwordMatches){
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken = await this.jwt.signAsync({ sub: user!.id, role: user!.role });
    return { accessToken };
  }
}



