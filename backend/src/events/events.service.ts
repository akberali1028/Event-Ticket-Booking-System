import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';

@Injectable()
export class EventsService {
    constructor(private readonly prisma:PrismaService){}
    
    create(dto: CreateEventDto){
        return this.prisma.event.create({
            data: {...dto, dateTime: new Date(dto.dateTime)}
        });
    }
}
