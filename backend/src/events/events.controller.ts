import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AdminGuard } from '../auth/admin.guard.js';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class EventsController {
    @Get()
    findall(){
        return [];
    }
    @Post()
    @UseGuards(AdminGuard)
    create(){
        return {};
    }
}
