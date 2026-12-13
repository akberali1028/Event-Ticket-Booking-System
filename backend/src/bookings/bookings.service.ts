import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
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

  cancel(userId: string, bookingId: string) {
    return this.prisma.$transaction(async (tx) => {
      // Conditional UPDATE, so two cancels at once can't both give the seats back.
      const { count } = await tx.booking.updateMany({
        where: { id: bookingId, userId, status: 'CONFIRMED', event: { dateTime: { gt: new Date() } } },
        data: { status: 'CANCELLED' },
      });
      const booking = await tx.booking.findUnique({ where: { id: bookingId } });
      if (!booking) throw new NotFoundException('Booking not found');
      if (count === 0) {
        if (booking.userId !== userId) throw new ForbiddenException('You can only cancel your own bookings');
        if (booking.status === 'CANCELLED') throw new ConflictException('Booking is already cancelled');
        throw new BadRequestException('This event has already started');
      }
      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });
      return booking;
    });
  }
}
