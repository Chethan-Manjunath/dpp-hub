import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import jwt from "jsonwebtoken";

const tenant = "11111111-1111-1111-1111-111111111111";
process.env.JWT_SECRET = "test-secret";
const auth = `Bearer ${jwt.sign({ tenantId: tenant }, "test-secret")}`;
const fakeDb = () => ({ query: vi.fn(async () => ({ rows: [] as unknown[] })) });

describe("batches", () => {
  it("rejects a request without a tenant", async () => {
    await request(createApp(fakeDb())).get("/batches").expect(401);
  });
  it("rejects an empty product name", async () => {
    const db = fakeDb();
    await request(createApp(db)).post("/batches").set("authorization", auth)
      .send({ productName: " ", batchNumber: "1" }).expect(400);
    expect(db.query).not.toHaveBeenCalled();
  });
  it("queries only the caller's tenant", async () => {
    const db = fakeDb();
    await request(createApp(db)).get("/batches").set("authorization", auth).expect(200);
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining("tenant_id = $1"), [tenant]);
  });
});
