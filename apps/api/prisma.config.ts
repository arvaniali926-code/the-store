import { defineConfig } from 'prisma/config';

const localOnlyFallback =
  'postgresql://store_local:local-only-not-a-credential@127.0.0.1:54329/store_local?schema=public';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? localOnlyFallback,
  },
});
