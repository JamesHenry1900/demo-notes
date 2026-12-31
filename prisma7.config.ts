// Prisma 7 configuration — https://pris.ly/prisma-config
// Prisma does not load .env on its own; dotenv/config brings env vars into scope.
// Migrations need the direct (unpooled) connection from Neon; the app runtime
// keeps using the pooled DATABASE_URL in src/lib/prisma.ts.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
