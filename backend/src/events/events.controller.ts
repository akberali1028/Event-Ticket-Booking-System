import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { EventsService } from './events.service.js';
import { SearchEventsDto } from './dto/search-events.dto.js';
import { AddSeatsDto } from './dto/add-seats.dto.js';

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

    @Get('search')
    search(@Query() filters: SearchEventsDto){
        return this.eventsService.search(filters);
    }

    @Put(':id')
    @UseGuards(AdminGuard)
    update(@Param('id') id: string, @Body() dto: CreateEventDto){
        return this.eventsService.update(id, dto);
    }

    @Post(':id/add-seats')
    @UseGuards(AdminGuard)
    @HttpCode(200)
    addSeats(@Param('id') id: string, @Body() dto: AddSeatsDto){
        return this.eventsService.addSeats(id, dto.seats);
    }

    @Delete(':id')
    @UseGuards(AdminGuard)
    @HttpCode(204)
    remove(@Param('id') id: string){
        return this.eventsService.remove(id);
    }
}
