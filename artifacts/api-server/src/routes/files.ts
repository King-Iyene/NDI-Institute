import { Router } from "express";
import { db, submissionsTable, forumPostsTable, courseLessonsTable, courseEnrollmentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { storageConfig, createSignedUpload, createSignedDownload, newObjectPath, cleanFileName, MAX_FILE_BYTES, PURPOSES, type Purpose } from "../lib/storage";

const router = Router();
const STAFF = ["teacher", "admin", "super_admin"];

router.post("/files/upload-url", requireAuth, async (req, res) => {
  try {
    const cfg = storageConfig();
    if (!cfg) { res.status(503).json({ error: "File storage is not set up yet. Please ask an administrator to finish the storage setup." }); return; }

    const { purpose, fileName, size } = req.body ?? {};
    if (!PURPOSES.includes(purpose)) { res.status(400).json({ error: "Invalid upload type" }); return; }
    if (purpose === "lesson" && !STAFF.includes(req.user!.role)) { res.status(403).json({ error: "Only teachers can upload course files" }); return; }
    if (typeof size !== "number" || !(size > 0)) { res.status(400).json({ error: "The file is empty" }); return; }
    if (size > MAX_FILE_BYTES) { res.status(400).json({ error: "Files can be at most 25 MB" }); return; }

    const name = cleanFileName(fileName);
    const path = newObjectPath(purpose as Purpose, req.user!.userId, name);
    const token = await createSignedUpload(cfg, path);
    res.json({ path, token, fileName: name, bucket: cfg.bucket, supabaseUrl: cfg.url, anonKey: cfg.anonKey });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not prepare the upload" });
  }
});

router.get("/files/download-url", requireAuth, async (req, res) => {
  try {
    const cfg = storageConfig();
    if (!cfg) { res.status(503).json({ error: "File storage is not set up yet." }); return; }

    const path = String(req.query.path ?? "");
    if (!path || path.length > 400 || path.includes("..")) { res.status(400).json({ error: "Invalid file" }); return; }
    const uid = req.user!.userId;
    const staff = STAFF.includes(req.user!.role);

    let allowed = false;
    let name: string | null = null;

    const submission = await db.query.submissionsTable.findFirst({ where: eq(submissionsTable.fileUrl, path) });
    if (submission) {
      allowed = staff || submission.studentId === uid;
      name = submission.fileName;
    } else {
      const post = await db.query.forumPostsTable.findFirst({ where: eq(forumPostsTable.fileUrl, path) });
      if (post) {
        allowed = true;
        name = post.fileName;
      } else {
        const lesson = await db.query.courseLessonsTable.findFirst({ where: eq(courseLessonsTable.fileUrl, path) });
        if (!lesson) { res.status(404).json({ error: "File not found" }); return; }
        name = lesson.fileName;
        if (staff) allowed = true;
        else {
          const enrolled = await db.select().from(courseEnrollmentsTable)
            .where(and(eq(courseEnrollmentsTable.courseId, lesson.courseId), eq(courseEnrollmentsTable.studentId, uid))).limit(1);
          allowed = enrolled.length > 0;
        }
      }
    }

    if (!allowed) { res.status(403).json({ error: "You do not have access to this file" }); return; }
    const url = await createSignedDownload(cfg, path, 300, name ?? undefined);
    res.json({ url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not open the file" });
  }
});

export default router;
