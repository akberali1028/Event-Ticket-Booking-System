import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  book(userId: string, eventId: string, tickets: number) {
    return this.prisma.$transaction(async (tx) => {
      // One conditional UPDATE: Postgres locks the row and re-checks the WHERE, so concurrent bookings can't oversell.
      const { count } = await tx.event.updateMany({
        where: { id: eventId, dateTime: { gt: new Date() }, seatsAvailable: { gte: tickets } },
        data: { seatsAvailable: { decrement: tickets } },
      });
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) throw new NotFoundException('Event not found');
      if (count === 0) {
        if (event.dateTime <= new Date()) throw new BadRequestException('This event has already started');
        throw new BadRequestException(`Only ${event.seatsAvailable} seats available`);
      }
      return tx.booking.create({
        data: { userId, eventId, tickets, totalPrice: event.ticketPrice.mul(tickets) },
      });
    });
  }

  findMine(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }
}
