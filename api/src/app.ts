import express from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { authRouter } from "./auth.js";
import { createHash } from "node:crypto";
import { documentsRouter } from "./documents.js";

export interface Db {
  query(sql: string, params: unknown[]): Promise<{ rows: unknown[] }>;
}

const newBatch = z.object({
  productName: z.string().trim().min(1),
  batchNumber: z.string().trim().min(1),
});

export function createApp(db: Db) {
  const app = express();
  app.use(express.json());
  app.use("/auth", authRouter(db));

  app.use("/batches", (req, res, next) => {
    const token = req.header("authorization")?.replace("Bearer ", "") ?? "";
    try {
      const user = jwt.verify(token, process.env.JWT_SECRET!) as { tenantId: string };
      res.locals.tenantId = user.tenantId;
      next();
    } catch {
      res.status(401).json({ error: "Please log in" });
    }
  });
  
  app.use("/batches", documentsRouter(db));
  app.get("/batches", async (_req, res) => {
    const { rows } = await db.query(
      "SELECT * FROM product_batches WHERE tenant_id = $1 ORDER BY created_at DESC",
      [res.locals.tenantId],
    );
    res.json(rows);
  });

  app.post("/batches", async (req, res) => {
    const body = newBatch.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: "Invalid batch" });
    try {
      const { rows } = await db.query(
        "INSERT INTO product_batches (tenant_id, product_name, batch_number) VALUES ($1,$2,$3) RETURNING *",
        [res.locals.tenantId, body.data.productName, body.data.batchNumber],
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      if ((err as { code?: string }).code === "23505")
        return void res.status(409).json({ error: "Batch number already exists" });
      throw err;
    }
  });
  app.post("/batches/:id/publish", async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) return void res.status(404).json({ error: "Batch not found" });

    const found = await db.query(
      "SELECT id, product_name, batch_number FROM product_batches WHERE id = $1 AND tenant_id = $2 AND status <> 'PUBLISHED'",
      [id.data, res.locals.tenantId],
    );
    if (!found.rows[0]) return void res.status(404).json({ error: "Batch not found or already published" });

    const hash = createHash("sha256").update(JSON.stringify(found.rows[0])).digest("hex");
    const { rows } = await db.query(
      "UPDATE product_batches SET status = 'PUBLISHED', passport_hash = $1 WHERE id = $2 AND tenant_id = $3 RETURNING *",
      [hash, id.data, res.locals.tenantId],
    );
    res.json(rows[0]);
  });

  // Public: no login, published batches only
  app.get("/passport/:id", async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) return void res.status(404).json({ error: "Passport not found" });
    const { rows } = await db.query(
      "SELECT product_name, batch_number, status, passport_hash FROM product_batches WHERE id = $1 AND status = 'PUBLISHED'",
      [id.data],
    );
    if (!rows[0]) return void res.status(404).json({ error: "Passport not found" });
    res.json(rows[0]);
  });
  return app;
}