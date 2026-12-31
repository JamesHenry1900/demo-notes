import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("prisma client", () => {
  it("exposes the Note model without connecting to the database", async () => {
    process.env.DATABASE_URL ??= "postgresql://user:pass@localhost:5432/test";

    const { prisma } = await import("@/lib/prisma");

    expect(typeof prisma.note.findMany).toBe("function");
    expect(typeof prisma.note.create).toBe("function");
    expect(typeof prisma.note.delete).toBe("function");
  });
});
