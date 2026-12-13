import { execSync } from 'node:child_process';
import path from 'node:path';
import type { TestProject } from 'vitest/node';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

/** Brings the test database up to the latest migration and empties it, so every run starts clean. */
export default async function setup(project: TestProject) {
  const url = project.config.env.DATABASE_URL!; // set in vitest.config.e2e.ts
  const database = new URL(url).pathname.slice(1);
  if (!database.endsWith('_test')) throw new Error(`Refusing to wipe "${database}": e2e tests only run on a *_test database`);

  // Prisma's CLI can't read its config from a lowercase drive letter on Windows (c:\ vs C:\).
  const cwd = path.resolve(import.meta.dirname, '..').replace(/^[a-z]:/, (drive) => drive.toUpperCase());
  execSync('npx prisma migrate deploy', { cwd, env: { ...process.env, DATABASE_URL: url }, stdio: 'inherit' });

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  await prisma.$executeRawUnsafe('TRUNCATE "Booking", "Event", "User"');
  await prisma.$disconnect();
}
