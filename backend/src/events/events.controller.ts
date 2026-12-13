import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class EventsController {
    @Get()
    findall(){
        return [];
    }
}
