import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { SearchEventsDto } from './dto/search-events.dto.js';

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateEventDto) {
    try {
      return await this.prisma.event.create({
        data: { ...dto, dateTime: new Date(dto.dateTime) },
      });
    } catch (error) {
      this.rethrow(error);
    }
  }

  async update(id: string, dto: CreateEventDto) {
    try {
      return await this.prisma.event.update({
        where: { id },
        data: { ...dto, dateTime: new Date(dto.dateTime) },
      });
    } catch (error) {
      this.rethrow(error);
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.event.delete({ where: { id } });
    } catch (error) {
      this.rethrow(error);
    }
  }

  async addSeats(id: string, seats: number) {
    try {
      return await this.prisma.event.update({
        where: { id },
        data: { seatsAvailable: { increment: seats } },
      });
    } catch (error) {
      this.rethrow(error);
    }
  }

  /** Turns Prisma's duplicate-code, record-not-found and still-has-bookings errors into 409, 404 and 409. */
  private rethrow(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') throw new ConflictException('Event code already exists');
      if (error.code === 'P2025') throw new NotFoundException('Event not found');
      if (error.code === 'P2003') throw new ConflictException('Event has bookings and cannot be deleted');
    }
    throw error;
  }
  findUpcooming(){
    return this.prisma.event.findMany({
        where: {dateTime: { gt: new Date()}},
        orderBy: { dateTime: 'asc'},
    })
  }

  search(filters: SearchEventsDto) {
    return this.prisma.event.findMany({
      where: {
        name: filters.name ? { contains: filters.name, mode: 'insensitive' } : undefined,
        venue: filters.venue ? { contains: filters.venue, mode: 'insensitive' } : undefined,
        category: filters.category,
        dateTime: { gte: filters.from ? new Date(filters.from) : undefined, lte: filters.to ? new Date(filters.to) : undefined },
        ticketPrice: { gte: filters.minPrice, lte: filters.maxPrice },
      },
      orderBy: { dateTime: 'asc' },
    });
  }
}
