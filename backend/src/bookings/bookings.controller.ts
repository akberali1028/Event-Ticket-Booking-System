import { Body, Controller, Get, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { BookingsService } from './bookings.service.js';
import { BookTicketsDto } from './dto/book-tickets.dto.js';

type AuthedRequest = { user: { sub: string } };

@Controller()
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post('events/:id/book')
  book(@Req() req: AuthedRequest, @Param('id') eventId: string, @Body() dto: BookTicketsDto) {
    return this.bookingsService.book(req.user.sub, eventId, dto.tickets);
  }

  @Get('bookings/me')
  findMine(@Req() req: AuthedRequest) {
    return this.bookingsService.findMine(req.user.sub);
  }

  @Post('bookings/:id/cancel')
  @HttpCode(200)
  cancel(@Req() req: AuthedRequest, @Param('id') bookingId: string) {
    return this.bookingsService.cancel(req.user.sub, bookingId);
  }
}
