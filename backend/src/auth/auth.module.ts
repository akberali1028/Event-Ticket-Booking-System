import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { ConfigService } from '@nestjs/config';
import {JwtModule} from '@nestjs/jwt'
@Module({
  imports: [
    JwtModule.registerAsync({
      global:true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret:config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn:'1h'},
      }),
    }),
    PrismaModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
