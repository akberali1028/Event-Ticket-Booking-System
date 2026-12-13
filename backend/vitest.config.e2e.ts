import 'dotenv/config';
import { defineConfig } from 'vitest/config';

// e2e tests write and wipe data, so they get their own database: the dev database's name + "_test".
const testDatabaseUrl = new URL(process.env.DATABASE_URL!);
testDatabaseUrl.pathname += '_test';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Set before the app boots; ConfigModule never overrides a variable that already exists.
    env: { DATABASE_URL: testDatabaseUrl.toString() },
    globalSetup: './test/global-setup.ts',
  },
});
