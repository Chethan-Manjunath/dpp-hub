import { Router } from "express";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import { promisify } from "node:util";
import { z } from "zod";
import type { Db } from "./app.js";

const scryptAsync = promisify(scrypt);

const signup = z.object({
  company: z.string().trim().min(1),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8),
});

export function authRouter(db: Db) {
  const router = Router();

  router.post("/signup", async (req, res) => {
    const body = signup.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: "Invalid details" });

    const { company, email, password } = body.data;
    const salt = randomBytes(16).toString("hex");
    const hash = ((await scryptAsync(password, salt, 64)) as Buffer).toString("hex");

    try {
      const { rows } = await db.query(
        `WITH t AS (INSERT INTO tenants (name) VALUES ($1) RETURNING id)
         INSERT INTO users (tenant_id, email, role, password_salt, password_hash)
         SELECT id, $2, 'ADMIN', $3, $4 FROM t
         RETURNING id, tenant_id, email, role`,
        [company, email, salt, hash],
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      if ((err as { code?: string }).code === "23505")
        return void res.status(409).json({ error: "Email already registered" });
      throw err;
    }
  });
  router.post("/login", async (req, res) => {
    const body = signup.pick({ email: true, password: true }).safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: "Invalid details" });

    const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [body.data.email]);
    const user = rows[0] as
      | { id: string; tenant_id: string; role: string; password_salt: string; password_hash: string }
      | undefined;
    const hash = user && ((await scryptAsync(body.data.password, user.password_salt, 64)) as Buffer);

    if (!user || !hash || !timingSafeEqual(hash, Buffer.from(user.password_hash, "hex")))
      return void res.status(401).json({ error: "Wrong email or password" });

    const token = jwt.sign(
      { sub: user.id, tenantId: user.tenant_id, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: "1h" },
    );
    res.json({ token });
  });
  return router;
}