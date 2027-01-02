import { Router } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { z } from "zod";
import type { Db } from "./app.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

export function documentsRouter(db: Db) {
  const router = Router();

  router.post("/:id/documents", upload.single("file"), async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) return void res.status(404).json({ error: "Batch not found" });

    const batch = await db.query(
      "SELECT id FROM product_batches WHERE id = $1 AND tenant_id = $2",
      [id.data, res.locals.tenantId],
    );
    if (!batch.rows[0]) return void res.status(404).json({ error: "Batch not found" });

    if (!req.file || req.file.buffer.subarray(0, 5).toString() !== "%PDF-")
      return void res.status(400).json({ error: "Please upload a PDF" });

    await mkdir("uploads", { recursive: true });
    const path = `uploads/${randomUUID()}.pdf`;
    await writeFile(path, req.file.buffer);

    const { rows } = await db.query(
      "INSERT INTO compliance_documents (batch_id, file_path) VALUES ($1, $2) RETURNING id, status",
      [id.data, path],
    );
    res.status(201).json(rows[0]);
  });

  return router;
}