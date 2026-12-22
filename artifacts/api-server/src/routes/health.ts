import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";
import { pool } from "@workspace/db";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
});

// Public endpoint: answers only whether the database check passed. Details go to the server log,
// never into the response.
router.get("/healthz/db", async (_req, res) => {
  try {
    await pool.query("select 1 from users limit 1");
    res.json({ ok: true });
  } catch (err: any) {
    const message = String(err?.message || err).replace(/postgres(ql)?:\/\/\S+/gi, "[url]");
    logger.error({ code: err?.code ?? null, message }, "Database health check failed");
    res.status(500).json({ ok: false });
  }
});

export default router;
