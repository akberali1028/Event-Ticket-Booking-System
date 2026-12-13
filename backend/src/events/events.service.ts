import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateEventDto) {
    try {
      return await this.prisma.event.create({
        data: { ...dto, dateTime: new Date(dto.dateTime) },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Event code already exists');
      }
      throw error;
    }
  }
  findUpcooming(){
    return this.prisma.event.findMany({
        where: {dateTime: { gt: new Date()}},
        orderBy: { dateTime: 'asc'},
    })
  }
}