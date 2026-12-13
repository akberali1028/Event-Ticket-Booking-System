import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { EventsService } from './events.service.js';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class EventsController {
    constructor(private readonly eventsService:EventsService){}
    @Post()
    @UseGuards(AdminGuard)
    create(@Body() dto:CreateEventDto){
        return this.eventsService.create(dto);
    }

    @Get()
    findAll(){
        return this.eventsService.findUpcooming();
    }
}
