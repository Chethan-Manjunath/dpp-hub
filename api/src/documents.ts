import { Router } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import type { Db } from "./app.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const uuid = z.string().uuid();

export function documentsRouter(db: Db) {
  const router = Router();

  // Every route below first checks the batch belongs to your company
  router.param("id", async (_req, res, next, id) => {
    if (!uuid.safeParse(id).success) return void res.status(404).json({ error: "Batch not found" });
    const { rows } = await db.query(
      "SELECT status FROM product_batches WHERE id = $1 AND tenant_id = $2",
      [id, res.locals.tenantId],
    );
    if (!rows[0]) return void res.status(404).json({ error: "Batch not found" });
    res.locals.status = (rows[0] as { status: string }).status;
    next();
  });

  router.post("/:id/documents", upload.single("file"), async (req, res) => {
    if (res.locals.status === "PUBLISHED")
      return void res.status(409).json({ error: "Batch is already published" });
    if (!req.file || req.file.buffer.subarray(0, 5).toString() !== "%PDF-")
      return void res.status(400).json({ error: "Please upload a PDF" });

    await mkdir("uploads", { recursive: true });
    const path = `uploads/${randomUUID()}.pdf`;
    await writeFile(path, req.file.buffer);
    const { rows } = await db.query(
      "INSERT INTO compliance_documents (batch_id, file_path) VALUES ($1, $2) RETURNING id, status",
      [req.params.id, path],
    );
    res.status(201).json(rows[0]);
  });

  router.get("/:id/documents", async (req, res) => {
    const { rows } = await db.query(
      "SELECT id, status FROM compliance_documents WHERE batch_id = $1",
      [req.params.id],
    );
    res.json(rows);
  });

  router.get("/:id/documents/:docId/file", async (req, res) => {
    if (!uuid.safeParse(req.params.docId).success) return void res.sendStatus(404);
    const { rows } = await db.query(
      "SELECT file_path FROM compliance_documents WHERE id = $1 AND batch_id = $2",
      [req.params.docId, req.params.id],
    );
    if (!rows[0]) return void res.sendStatus(404);
    res.sendFile(resolve((rows[0] as { file_path: string }).file_path));
  });

  router.post("/:id/documents/:docId/approve", async (req, res) => {
    if (!uuid.safeParse(req.params.docId).success) return void res.sendStatus(404);
    const { rows } = await db.query(
      "UPDATE compliance_documents SET status = 'APPROVED' WHERE id = $1 AND batch_id = $2 RETURNING id, status",
      [req.params.docId, req.params.id],
    );
    if (!rows[0]) return void res.status(404).json({ error: "Document not found" });
    res.json(rows[0]);
  });

  // Runs before the publish route in app.ts
  router.post("/:id/publish", async (req, res, next) => {
    const { rows } = await db.query(
      "SELECT status FROM compliance_documents WHERE batch_id = $1",
      [req.params.id],
    );
    const ready = rows.length > 0 && rows.every((d) => (d as { status: string }).status === "APPROVED");
    if (!ready) return void res.status(409).json({ error: "Approve all certificates before publishing" });
    next();
  });

  return router;
}