import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";
import { pool } from "@workspace/db";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
});

router.get("/healthz/db", async (_req, res) => {
  let host: string | null = null;
  let port: string | null = null;
  try {
    const u = new URL(process.env.DATABASE_URL || "");
    host = u.hostname;
    port = u.port || "5432";
  } catch {}
  const env = { databaseHost: host, databasePort: port, hasJwtSecret: !!process.env.JWT_SECRET };
  try {
    const r = await pool.query("select count(*)::int as users from users");
    res.json({ ok: true, ...env, users: r.rows[0].users });
  } catch (err: any) {
    const message = String(err?.message || err).replace(/postgres(ql)?:\/\/\S+/gi, "[url]");
    res.status(500).json({ ok: false, ...env, code: err?.code ?? null, message });
  }
});

export default router;
