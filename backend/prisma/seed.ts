import 'dotenv/config';
import { hash } from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Category } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

/** `days` from today at `hour`:00 local time, so the demo events stay upcoming whenever you seed. */
const at = (days: number, hour: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
};

const events: [string, string, string, Category, Date, number, number][] = [
  ['NGT-0401', 'Neon Garden Live', 'Hall 7, Riverside Arena', 'CONCERT', at(2, 20), 1499, 240],
  ['DEVC-26', 'DevCon Bengaluru 2026', 'KTPO Convention Centre', 'CONFERENCE', at(4, 9), 3999, 18],
  ['IPL-FIN', 'City Strikers vs Harbour Kings', 'Lakeside Stadium', 'SPORTS', at(5, 19), 899, 0],
  ['HMLT-12', 'Hamlet, in the round', 'Prithvi Theatre', 'THEATRE', at(6, 19), 650, 7],
  ['JAZZ-NOV', 'Late Night Jazz Sessions', 'The Blue Door', 'CONCERT', at(8, 21), 799, 80],
  ['UXS-03', 'Design Systems Summit', 'Hyatt Ballroom', 'CONFERENCE', at(11, 10), 2499, 150],
  ['MRTH-26', 'Sunrise Half Marathon', 'Marine Drive', 'SPORTS', at(13, 6), 499, 900],
  ['MKBH-07', 'Much Ado About Nothing', 'NCPA Tata Theatre', 'THEATRE', at(15, 18), 1200, 85],
  ['PAST-01', 'Indie Rock Night (yesterday)', 'Hard Rock Cafe', 'CONCERT', at(-1, 20), 999, 40],
];

const password = await hash('demo-pass-123', 10);
// Resets the demo admin's password and role, so the login in the README always works.
await prisma.user.upsert({
  where: { email: 'admin@demo.test' },
  update: { password, role: 'ADMIN' },
  create: { email: 'admin@demo.test', name: 'Demo Admin', password, role: 'ADMIN' },
});

// Existing events are left alone, so re-seeding never undoes bookings or admin edits.
for (const [code, name, venue, category, dateTime, ticketPrice, seatsAvailable] of events) {
  await prisma.event.upsert({
    where: { code },
    update: {},
    create: { code, name, venue, category, dateTime, ticketPrice, seatsAvailable },
  });
}

console.log(`Seeded admin@demo.test and ${events.length} events`);
await prisma.$disconnect();
