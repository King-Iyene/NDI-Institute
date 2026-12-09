import { useState, useEffect, useMemo } from "react";
import { useAuth, apiFetch } from "../auth-context";
import { Link, useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ClipboardList, Clock, ChevronLeft, Send, FileQuestion, Plus, CalendarClock, Trophy, BookOpen, Trash2, CheckCircle2, Timer } from "lucide-react";
import { PageHeader, EmptyState, LoadingBlock, fmtDate, initials, statusOf, statusStyle, StatusPill, timeLabel, type AssignmentStatusKey } from "../components/shared";
import { AssignmentFormDialog, type CourseOption } from "../components/assignment-form";
import { FileAttach, FileLink, type UploadedFile } from "../components/file-upload";

interface Assignment {
  id: number; courseId: number; title: string; description: string | null;
  type: "assignment" | "quiz"; startDate: string; dueDate: string;
  totalPoints: number; course: { id: number; title: string };
  submissionCount?: number;
}

interface Submission {
  id: number; assignmentId: number; studentId: number; content: string | null;
  fileUrl: string | null; fileName: string | null; grade: number | null;
  feedback: string | null; submittedAt: string; gradedAt: string | null;
  student: { id: number; firstName: string; lastName: string; email: string };
}

function TypeIcon({ type, size = "md" }: { type: Assignment["type"]; size?: "md" | "lg" }) {
  const dim = size === "lg" ? "h-12 w-12" : "h-10 w-10";
  return (
    <span className={`flex ${dim} shrink-0 items-center justify-center rounded-xl ${type === "quiz" ? "bg-violet-50 text-violet-600" : "bg-blue-50 text-blue-600"}`}>
      {type === "quiz" ? <FileQuestion className="h-5 w-5" /> : <ClipboardList className="h-5 w-5" />}
    </span>
  );
}

export function AssignmentsPage() {
  const { user, token } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState<"all" | "assignment" | "quiz">("all");
  const [status, setStatus] = useState<"all" | AssignmentStatusKey>("all");

  const canCreate = !!user && ["teacher", "admin", "super_admin"].includes(user.role);

  async function load() {
    const [a, c] = await Promise.all([
      apiFetch("/assignments", { token: token! }),
      canCreate ? apiFetch("/courses", { token: token! }).catch(() => []) : Promise.resolve([]),
    ]);
    setAssignments(a);
    setCourses((c as any[]).filter((x) => user!.role !== "teacher" || x.teacherId === user!.id).map((x) => ({ id: x.id, title: x.title })));
  }

  useEffect(() => { load().catch(console.error).finally(() => setLoading(false)); /* eslint-disable-next-line */ }, [token]);

  const counts = useMemo(() => ({
    open: assignments.filter((a) => statusOf(a) === "open").length,
    upcoming: assignments.filter((a) => statusOf(a) === "upcoming").length,
    closed: assignments.filter((a) => statusOf(a) === "closed").length,
  }), [assignments]);

  const rank: Record<AssignmentStatusKey, number> = { open: 0, upcoming: 1, closed: 2 };
  const visible = useMemo(() => assignments
    .filter((a) => (type === "all" || a.type === type) && (status === "all" || statusOf(a) === status))
    .sort((a, b) => rank[statusOf(a)] - rank[statusOf(b)] || new Date(statusOf(a) === "closed" ? b.dueDate : a.dueDate).getTime() - new Date(statusOf(a) === "closed" ? a.dueDate : b.dueDate).getTime()),
  [assignments, type, status]);

  if (loading) return <LoadingBlock />;

  const stats: { key: AssignmentStatusKey | "all"; label: string; value: number; icon: typeof Timer; tone: string }[] = [
    { key: "open", label: "Open now", value: counts.open, icon: Timer, tone: "bg-emerald-50 text-emerald-600" },
    { key: "upcoming", label: "Upcoming", value: counts.upcoming, icon: CalendarClock, tone: "bg-amber-50 text-amber-600" },
    { key: "closed", label: "Closed", value: counts.closed, icon: CheckCircle2, tone: "bg-slate-100 text-slate-500" },
    { key: "all", label: "Total", value: assignments.length, icon: ClipboardList, tone: "bg-blue-50 text-blue-600" },
  ];

  return (
    <div>
      <PageHeader
        title="Assignments & quizzes"
        subtitle={canCreate ? "Create work, set open and due dates, and grade submissions." : "See what is open, what is coming, and what you have done."}
        action={canCreate && (
          <AssignmentFormDialog courses={courses} onCreated={() => load().catch(console.error)}
            trigger={<Button className="h-10 bg-[#FF6A2B] text-white hover:bg-[#f05d1d]"><Plus className="mr-2 h-4 w-4" /> New assignment</Button>} />
        )}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <button key={s.key} onClick={() => setStatus(s.key)}
            className={`flex items-center gap-3 rounded-xl border bg-white p-4 text-left transition hover:shadow-md ${status === s.key ? "border-[#FF6A2B] ring-2 ring-[#FF6A2B]/15" : "border-[#e3e7e4]"}`}>
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.tone}`}><s.icon className="h-5 w-5" /></span>
            <span><span className="block text-[22px] font-bold leading-none text-[#0f1f18]">{s.value}</span><span className="mt-1 block text-[12.5px] text-[#5d6b64]">{s.label}</span></span>
          </button>
        ))}
      </div>

      <div className="mb-5 flex gap-1 self-start rounded-lg bg-[#eef1ee] p-1 sm:w-fit">
        {([["all", "All"], ["assignment", "Assignments"], ["quiz", "Quizzes"]] as const).map(([k, label]) => (
          <button key={k} onClick={() => setType(k)}
            className={`rounded-md px-4 py-1.5 text-[13px] font-medium transition ${type === k ? "bg-white text-[#0f1f18] shadow-sm" : "text-[#5d6b64] hover:text-[#0f1f18]"}`}>{label}</button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Nothing here" text={assignments.length === 0 ? (canCreate ? "Create an assignment or quiz to get started." : "Assignments and quizzes will appear here.") : "No items match these filters."} />
      ) : (
        <div className="space-y-3">
          {visible.map((a) => {
            const st = statusOf(a);
            return (
              <Link key={a.id} href={`/portal/assignments/${a.id}`}>
                <div className="group relative flex cursor-pointer flex-wrap items-center justify-between gap-4 overflow-hidden rounded-xl border border-[#e3e7e4] bg-white p-4 pl-5 transition hover:shadow-md">
                  <span className={`absolute inset-y-0 left-0 w-1 ${statusStyle[st].bar}`} />
                  <div className="flex min-w-0 items-center gap-4">
                    <TypeIcon type={a.type} />
                    <div className="min-w-0">
                      <h3 className="truncate text-[15px] font-semibold text-[#0f1f18]">{a.title}</h3>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-[#5d6b64]">
                        <span className="inline-flex items-center gap-1"><BookOpen className="h-3 w-3" /> {a.course.title}</span>
                        <span>·</span><span className="capitalize">{a.type}</span><span>·</span><span>{a.totalPoints} pts</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="hidden text-right sm:block">
                      <p className="flex items-center justify-end gap-1.5 text-[13px] font-medium text-[#34423b]"><Clock className="h-3.5 w-3.5" /> {timeLabel(a)}</p>
                      <p className="text-[12px] text-[#8a968f]">Due {fmtDate(a.dueDate)}</p>
                    </div>
                    <StatusPill status={st} />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AssignmentDetailPage() {
  const { user, token } = useAuth();
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitContent, setSubmitContent] = useState("");
  const [submitFile, setSubmitFile] = useState<UploadedFile | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [grading, setGrading] = useState<{ id: number; grade: string; feedback: string } | null>(null);

  const isTeacher = !!user && ["teacher", "admin", "super_admin"].includes(user.role);

  useEffect(() => {
    Promise.all([
      apiFetch("/assignments", { token: token! }).then((all: Assignment[]) => all.find((a) => a.id === Number(params.id))),
      apiFetch(`/assignments/${params.id}/submissions`, { token: token! }),
    ]).then(([a, s]) => { setAssignment(a || null); setSubmissions(s); }).catch(console.error).finally(() => setLoading(false));
  }, [params.id, token]);

  const refreshSubs = async () => setSubmissions(await apiFetch(`/assignments/${params.id}/submissions`, { token: token! }));

  async function handleSubmit() {
    setSubmitting(true);
    try {
      await apiFetch(`/assignments/${params.id}/submit`, { method: "POST", body: JSON.stringify({ content: submitContent, fileUrl: submitFile?.path, fileName: submitFile?.name }), token: token! });
      await refreshSubs(); setSubmitContent(""); setSubmitFile(null);
    } catch (err: any) { alert(err.message); }
    setSubmitting(false);
  }

  async function handleGrade() {
    if (!grading) return;
    try {
      await apiFetch(`/submissions/${grading.id}/grade`, { method: "PUT", body: JSON.stringify({ grade: Number(grading.grade), feedback: grading.feedback }), token: token! });
      await refreshSubs(); setGrading(null);
    } catch (err: any) { alert(err.message); }
  }

  async function handleDelete() {
    if (!confirm("Delete this assignment and all its submissions?")) return;
    try { await apiFetch(`/assignments/${params.id}`, { method: "DELETE", token: token! }); navigate("/portal/assignments"); }
    catch (err: any) { alert(err.message); }
  }

  if (loading) return <LoadingBlock />;
  if (!assignment) return <EmptyState icon={ClipboardList} title="Assignment not found" action={<Button variant="outline" onClick={() => navigate("/portal/assignments")}>Back to assignments</Button>} />;

  const st = statusOf(assignment);
  const mySubmission = submissions.find((s) => s.studentId === user?.id);
  const graded = submissions.filter((s) => s.grade !== null).length;

  const details: [string, string, typeof Clock][] = [
    ["Course", assignment.course.title, BookOpen],
    ["Opens", fmtDate(assignment.startDate), CalendarClock],
    ["Due", fmtDate(assignment.dueDate), Clock],
    ["Points", `${assignment.totalPoints}`, Trophy],
  ];

  return (
    <div>
      <button onClick={() => navigate("/portal/assignments")} className="mb-4 flex items-center gap-1 text-[13.5px] text-[#5d6b64] transition hover:text-[#0f1f18]"><ChevronLeft className="h-4 w-4" /> All assignments</button>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#e3e7e4] bg-white p-6">
        <div className="flex items-start gap-4">
          <TypeIcon type={assignment.type} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] font-bold leading-tight tracking-tight text-[#0f1f18]">{assignment.title}</h1>
              <StatusPill status={st} />
            </div>
            <p className="mt-1.5 text-[14px] text-[#5d6b64]"><span className="capitalize">{assignment.type}</span> · {timeLabel(assignment)}</p>
          </div>
        </div>
        {isTeacher && <Button variant="outline" onClick={handleDelete} className="h-9 text-red-600 hover:bg-red-50 hover:text-red-700"><Trash2 className="mr-2 h-4 w-4" /> Delete</Button>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#e3e7e4] bg-white p-6">
            <h2 className="text-[15px] font-semibold text-[#0f1f18]">Instructions</h2>
            <p className="mt-3 whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#34423b]">{assignment.description || "No instructions were added."}</p>
          </section>

          {user?.role === "student" && (
            <section className="rounded-2xl border border-[#e3e7e4] bg-white p-6">
              <h2 className="text-[15px] font-semibold text-[#0f1f18]">Your submission</h2>
              {mySubmission ? (
                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[12.5px] font-semibold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Submitted {fmtDate(mySubmission.submittedAt)}</span>
                    {mySubmission.grade !== null && <span className="rounded-full bg-[#0c3b2e] px-3 py-1 text-[12.5px] font-semibold text-white">{mySubmission.grade} / {assignment.totalPoints}</span>}
                  </div>
                  {mySubmission.content && <p className="whitespace-pre-wrap rounded-xl bg-[#f5f6f4] p-4 text-[14.5px] leading-relaxed text-[#34423b]">{mySubmission.content}</p>}
                  {mySubmission.fileUrl && <FileLink path={mySubmission.fileUrl} name={mySubmission.fileName} />}
                  {mySubmission.feedback && <div className="rounded-xl border border-[#FF6A2B]/25 bg-[#FF6A2B]/5 p-4 text-[14px]"><p className="text-[12px] font-semibold uppercase tracking-wide text-[#FF6A2B]">Teacher feedback</p><p className="mt-1.5 text-[#34423b]">{mySubmission.feedback}</p></div>}
                </div>
              ) : st === "open" ? (
                <div className="mt-4 space-y-3">
                  <Textarea value={submitContent} onChange={(e) => setSubmitContent(e.target.value)} placeholder="Type your answer here, or attach a file below..." rows={8} className="text-[14.5px]" />
                  <FileAttach purpose="submission" value={submitFile} onChange={setSubmitFile} disabled={submitting} label="Attach a document or file" />
                  <div className="flex items-center justify-between">
                    <p className="text-[12.5px] text-[#8a968f]">{timeLabel(assignment)}</p>
                    <Button onClick={handleSubmit} disabled={(!submitContent.trim() && !submitFile) || submitting} className="h-10 bg-[#FF6A2B] px-5 text-white hover:bg-[#f05d1d]"><Send className="mr-2 h-4 w-4" /> {submitting ? "Submitting..." : "Submit"}</Button>
                  </div>
                </div>
              ) : (
                <p className="mt-3 rounded-xl bg-[#f5f6f4] p-4 text-[14px] text-[#5d6b64]">
                  {st === "upcoming" ? `This ${assignment.type} opens on ${fmtDate(assignment.startDate)}.` : `This ${assignment.type} closed on ${fmtDate(assignment.dueDate)} and no longer accepts submissions.`}
                </p>
              )}
            </section>
          )}

          {isTeacher && (
            <section className="rounded-2xl border border-[#e3e7e4] bg-white p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-[#0f1f18]">Submissions <span className="ml-1 text-[#8a968f]">{submissions.length}</span></h2>
                <span className="text-[12.5px] text-[#5d6b64]">{graded} graded</span>
              </div>
              {submissions.length === 0 ? <p className="mt-4 text-[14px] text-[#5d6b64]">No submissions yet.</p> : (
                <div className="mt-4 space-y-3">
                  {submissions.map((s) => (
                    <div key={s.id} className="rounded-xl border border-[#e3e7e4] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#eef1ee] text-[12px] font-semibold text-[#34423b]">{initials(s.student.firstName, s.student.lastName)}</span>
                          <div><p className="text-[14.5px] font-medium text-[#0f1f18]">{s.student.firstName} {s.student.lastName}</p><p className="text-[12px] text-[#8a968f]">{fmtDate(s.submittedAt)}</p></div>
                        </div>
                        <div className="flex items-center gap-2">
                          {s.grade !== null && <span className="rounded-full bg-[#0c3b2e] px-3 py-1 text-[12.5px] font-semibold text-white">{s.grade} / {assignment.totalPoints}</span>}
                          <Button size="sm" variant="outline" onClick={() => setGrading({ id: s.id, grade: s.grade !== null ? String(s.grade) : "", feedback: s.feedback ?? "" })}>{s.grade !== null ? "Edit grade" : "Grade"}</Button>
                        </div>
                      </div>
                      {s.content && <p className="mt-3 whitespace-pre-wrap rounded-lg bg-[#f5f6f4] p-3 text-[14px] leading-relaxed text-[#34423b]">{s.content}</p>}
                      {s.fileUrl && <div className="mt-3"><FileLink path={s.fileUrl} name={s.fileName} /></div>}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-[#e3e7e4] bg-white p-5">
          <h2 className="text-[15px] font-semibold text-[#0f1f18]">Details</h2>
          <dl className="mt-4 space-y-4">
            {details.map(([label, value, Icon]) => (
              <div key={label} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#eef1ee] text-[#5d6b64]"><Icon className="h-4 w-4" /></span>
                <div><dt className="text-[12px] text-[#8a968f]">{label}</dt><dd className="text-[14px] font-medium text-[#0f1f18]">{value}</dd></div>
              </div>
            ))}
          </dl>
        </aside>
      </div>

      <Dialog open={!!grading} onOpenChange={(o) => { if (!o) setGrading(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle className="text-[18px]">Grade submission</DialogTitle></DialogHeader>
          {grading && (
            <div className="mt-2 space-y-4">
              <div className="space-y-1.5"><Label>Grade (out of {assignment.totalPoints})</Label><Input type="number" value={grading.grade} onChange={(e) => setGrading((g) => g && { ...g, grade: e.target.value })} min={0} max={assignment.totalPoints} /></div>
              <div className="space-y-1.5"><Label>Feedback (optional)</Label><Textarea value={grading.feedback} onChange={(e) => setGrading((g) => g && { ...g, feedback: e.target.value })} rows={4} /></div>
              <Button onClick={handleGrade} disabled={grading.grade === "" || Number(grading.grade) < 0 || Number(grading.grade) > assignment.totalPoints} className="h-11 w-full bg-[#FF6A2B] text-white hover:bg-[#f05d1d]">Save grade</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
