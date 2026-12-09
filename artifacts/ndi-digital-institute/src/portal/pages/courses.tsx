import { useState, useEffect, useMemo } from "react";
import { useAuth, apiFetch } from "../auth-context";
import { Link, useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, Plus, Users, Trash2, Video, ChevronLeft, ChevronDown, Search, PlayCircle, ClipboardList, FileQuestion, Layers, Clock, Paperclip } from "lucide-react";
import { PageHeader, EmptyState, LoadingBlock, courseGradient, initials, fmtDay, statusOf, StatusPill, timeLabel, embedUrl } from "../components/shared";
import { AssignmentFormDialog } from "../components/assignment-form";
import { FileAttach, FileLink, type UploadedFile } from "../components/file-upload";

interface Course {
  id: number; title: string; description: string | null; coverImage: string | null;
  teacherId: number; published: boolean; createdAt: string;
  teacher: { id: number; firstName: string; lastName: string };
  enrollmentCount: number;
}

interface Lesson { id: number; courseId: number; title: string; content: string | null; videoUrl: string | null; fileUrl: string | null; fileName: string | null; orderIndex: number }

interface CourseDetail extends Omit<Course, "enrollmentCount"> {
  lessons: Lesson[];
  enrollments: { id: number; enrolledAt: string; student: { id: number; firstName: string; lastName: string; email: string } }[];
}

interface CourseAssignment { id: number; title: string; type: "assignment" | "quiz"; startDate: string; dueDate: string; totalPoints: number }

function CoverArt({ course, className = "" }: { course: { id: number; title: string; coverImage: string | null }; className?: string }) {
  return (
    <div className={`overflow-hidden bg-gradient-to-br ${courseGradient(course.id)} ${className}`}>
      <BookOpen className="absolute -bottom-4 -right-3 h-28 w-28 text-white/10" />
      <span className="absolute bottom-3 left-4 text-[34px] font-bold tracking-tight text-white/25">{course.title.slice(0, 2).toUpperCase()}</span>
      {course.coverImage && (
        <img src={course.coverImage} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} className="absolute inset-0 h-full w-full object-cover" />
      )}
    </div>
  );
}

function PublishBadge({ published }: { published: boolean }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ring-1 ring-inset ${published ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-white/90 text-slate-600 ring-slate-200"}`}>
      {published ? "Published" : "Draft"}
    </span>
  );
}

export function CoursesPage() {
  const { user, token } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", coverImage: "" });
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");
  const [, navigate] = useLocation();

  useEffect(() => {
    apiFetch("/courses", { token: token! }).then(setCourses).catch(console.error).finally(() => setLoading(false));
  }, [token]);

  const canCreate = !!user && ["teacher", "admin", "super_admin"].includes(user.role);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) =>
      (filter === "all" || (filter === "published" ? c.published : !c.published)) &&
      (!q || c.title.toLowerCase().includes(q) || `${c.teacher.firstName} ${c.teacher.lastName}`.toLowerCase().includes(q)));
  }, [courses, query, filter]);

  async function createCourse() {
    setCreating(true);
    try {
      const body = { title: form.title.trim(), description: form.description, coverImage: form.coverImage.trim() || undefined };
      const course = await apiFetch("/courses", { method: "POST", body: JSON.stringify(body), token: token! });
      navigate(`/portal/courses/${course.id}`);
    } catch (err: any) { alert(err.message); }
    setCreating(false);
  }

  if (loading) return <LoadingBlock label="Loading courses..." />;

  const chips: { key: typeof filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: courses.length },
    { key: "published", label: "Published", count: courses.filter((c) => c.published).length },
    { key: "draft", label: "Drafts", count: courses.filter((c) => !c.published).length },
  ];

  return (
    <div>
      <PageHeader
        title="Courses"
        subtitle={canCreate ? "Create, publish and manage your courses." : "Browse courses and continue learning."}
        action={canCreate && (
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild><Button className="h-10 bg-[#FF6A2B] text-white hover:bg-[#f05d1d]"><Plus className="mr-2 h-4 w-4" /> New course</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle className="text-[18px]">Create a new course</DialogTitle></DialogHeader>
              <div className="mt-2 space-y-4">
                <div className="space-y-1.5"><Label>Title</Label><Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Introduction to Web Development" /></div>
                <div className="space-y-1.5"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="What will students learn?" rows={3} /></div>
                <div className="space-y-1.5"><Label>Cover image link (optional)</Label><Input value={form.coverImage} onChange={(e) => setForm((f) => ({ ...f, coverImage: e.target.value }))} placeholder="https://..." /></div>
                <Button onClick={createCourse} disabled={!form.title.trim() || creating} className="h-11 w-full bg-[#FF6A2B] text-white hover:bg-[#f05d1d]">{creating ? "Creating..." : "Create course"}</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a968f]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search courses or teachers"
            className="h-10 w-full rounded-lg border border-[#d5dbd7] bg-white pl-10 pr-3 text-[14px] outline-none transition placeholder:text-[#a3ada7] focus:border-[#FF6A2B] focus:ring-4 focus:ring-[#FF6A2B]/10" />
        </div>
        {canCreate && (
          <div className="flex gap-1 rounded-lg bg-[#eef1ee] p-1">
            {chips.map((c) => (
              <button key={c.key} onClick={() => setFilter(c.key)}
                className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition ${filter === c.key ? "bg-white text-[#0f1f18] shadow-sm" : "text-[#5d6b64] hover:text-[#0f1f18]"}`}>
                {c.label} <span className="ml-1 text-[#8a968f]">{c.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={BookOpen} title={courses.length === 0 ? "No courses yet" : "No courses match your search"}
          text={courses.length === 0 ? (canCreate ? "Create your first course to get started." : "Courses will appear here once they are published.") : "Try a different search or filter."} />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((c) => (
            <Link key={c.id} href={`/portal/courses/${c.id}`}>
              <article className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#e3e7e4] bg-white transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
                <div className="relative">
                  <CoverArt course={c} className="relative h-36" />
                  <div className="absolute left-3 top-3"><PublishBadge published={c.published} /></div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-[16.5px] font-semibold leading-snug text-[#0f1f18] group-hover:text-[#0c3b2e]">{c.title}</h3>
                  <p className="mt-1.5 line-clamp-2 min-h-[40px] text-[13.5px] leading-relaxed text-[#5d6b64]">{c.description || "No description yet."}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-[#eef1ee] pt-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0c3b2e] text-[10.5px] font-semibold text-white">{initials(c.teacher.firstName, c.teacher.lastName)}</span>
                      <span className="text-[13px] text-[#34423b]">{c.teacher.firstName} {c.teacher.lastName}</span>
                    </div>
                    <span className="flex items-center gap-1.5 text-[12.5px] text-[#5d6b64]"><Users className="h-3.5 w-3.5" /> {c.enrollmentCount}</span>
                  </div>
                </div>
              </article>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function CourseDetailPage() {
  const { user, token } = useAuth();
  const params = useParams<{ id: string }>();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [assignments, setAssignments] = useState<CourseAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddLesson, setShowAddLesson] = useState(false);
  const [lessonForm, setLessonForm] = useState({ title: "", content: "", videoUrl: "" });
  const [openLesson, setOpenLesson] = useState<number | null>(null);
  const [lessonFile, setLessonFile] = useState<UploadedFile | null>(null);
  const [, navigate] = useLocation();

  const isOwner = !!user && !!course && (course.teacherId === user.id || ["admin", "super_admin"].includes(user.role));
  const isEnrolled = !!user && !!course?.enrollments.some((e) => e.student.id === user.id);
  const canRead = isOwner || isEnrolled || user?.role !== "student";

  async function reload() {
    const [c, a] = await Promise.all([
      apiFetch(`/courses/${params.id}`, { token: token! }),
      apiFetch(`/courses/${params.id}/assignments`, { token: token! }).catch(() => []),
    ]);
    setCourse(c); setAssignments(a);
  }

  useEffect(() => { reload().catch(console.error).finally(() => setLoading(false)); /* eslint-disable-next-line */ }, [params.id, token]);

  async function act(fn: () => Promise<unknown>) {
    try { await fn(); await reload(); } catch (err: any) { alert(err.message); }
  }

  const enroll = () => act(() => apiFetch(`/courses/${params.id}/enroll`, { method: "POST", token: token! }));
  const togglePublish = () => act(() => apiFetch(`/courses/${params.id}`, { method: "PUT", body: JSON.stringify({ published: !course?.published }), token: token! }));
  const deleteLesson = (id: number) => { if (confirm("Delete this lesson?")) act(() => apiFetch(`/courses/${params.id}/lessons/${id}`, { method: "DELETE", token: token! })); };
  const addLesson = () => act(async () => {
    await apiFetch(`/courses/${params.id}/lessons`, { method: "POST", body: JSON.stringify({ ...lessonForm, fileUrl: lessonFile?.path, fileName: lessonFile?.name, orderIndex: course?.lessons.length || 0 }), token: token! });
    setShowAddLesson(false); setLessonForm({ title: "", content: "", videoUrl: "" }); setLessonFile(null);
  });

  if (loading) return <LoadingBlock />;
  if (!course) return <EmptyState icon={BookOpen} title="Course not found" action={<Button variant="outline" onClick={() => navigate("/portal/courses")}>Back to courses</Button>} />;

  const lessons = [...course.lessons].sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <div>
      <button onClick={() => navigate("/portal/courses")} className="mb-4 flex items-center gap-1 text-[13.5px] text-[#5d6b64] transition hover:text-[#0f1f18]"><ChevronLeft className="h-4 w-4" /> All courses</button>

      <div className="relative mb-6 overflow-hidden rounded-2xl">
        <CoverArt course={course} className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/35 to-black/10" />
        <div className="relative flex min-h-[210px] flex-col justify-end gap-4 p-6 sm:p-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl text-white">
            <div className="mb-3 flex items-center gap-2"><PublishBadge published={course.published} />{isEnrolled && <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[11.5px] font-semibold text-white">Enrolled</span>}</div>
            <h1 className="text-[28px] font-bold leading-tight tracking-tight sm:text-[32px]">{course.title}</h1>
            <p className="mt-2 text-[14px] text-white/75">by {course.teacher.firstName} {course.teacher.lastName} · Created {fmtDay(course.createdAt)}</p>
            <div className="mt-4 flex flex-wrap gap-4 text-[13px] text-white/85">
              <span className="flex items-center gap-1.5"><Layers className="h-4 w-4" /> {lessons.length} lessons</span>
              <span className="flex items-center gap-1.5"><Users className="h-4 w-4" /> {course.enrollments.length} students</span>
              <span className="flex items-center gap-1.5"><ClipboardList className="h-4 w-4" /> {assignments.length} assessments</span>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            {isOwner && <Button onClick={togglePublish} className="h-10 bg-white text-[#0f1f18] hover:bg-white/90">{course.published ? "Unpublish" : "Publish"}</Button>}
            {user?.role === "student" && !isEnrolled && <Button onClick={enroll} className="h-10 bg-[#FF6A2B] text-white hover:bg-[#f05d1d]">Enroll in course</Button>}
          </div>
        </div>
      </div>

      {course.description && <p className="mb-6 max-w-3xl text-[15px] leading-relaxed text-[#34423b]">{course.description}</p>}

      <Tabs defaultValue="lessons">
        <TabsList className="h-11 bg-[#eef1ee] p-1">
          <TabsTrigger value="lessons" className="px-4">Lessons <span className="ml-1.5 text-[#8a968f]">{lessons.length}</span></TabsTrigger>
          <TabsTrigger value="assessments" className="px-4">Assessments <span className="ml-1.5 text-[#8a968f]">{assignments.length}</span></TabsTrigger>
          {isOwner && <TabsTrigger value="students" className="px-4">Students <span className="ml-1.5 text-[#8a968f]">{course.enrollments.length}</span></TabsTrigger>}
        </TabsList>

        <TabsContent value="lessons" className="mt-5">
          {!canRead ? (
            <EmptyState icon={BookOpen} title="Enroll to read this course" text="Join the course to open its lessons and videos." action={<Button onClick={enroll} className="bg-[#FF6A2B] text-white hover:bg-[#f05d1d]">Enroll in course</Button>} />
          ) : (
            <div className="space-y-3">
              {lessons.map((lesson, i) => {
                const open = openLesson === lesson.id;
                const embed = lesson.videoUrl ? embedUrl(lesson.videoUrl) : null;
                return (
                  <div key={lesson.id} className="overflow-hidden rounded-xl border border-[#e3e7e4] bg-white">
                    <div className="flex items-center gap-3 p-4">
                      <button onClick={() => setOpenLesson(open ? null : lesson.id)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0c3b2e]/10 text-[13px] font-semibold text-[#0c3b2e]">{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-[15px] font-semibold text-[#0f1f18]">{lesson.title}</h3>
                          {lesson.videoUrl && <span className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-[#FF6A2B]"><PlayCircle className="h-3.5 w-3.5" /> Video lesson</span>}
                          {lesson.fileUrl && <span className="mt-0.5 ml-3 inline-flex items-center gap-1 text-[12px] text-[#5d6b64]"><Paperclip className="h-3.5 w-3.5" /> Attachment</span>}
                        </div>
                        <ChevronDown className={`h-5 w-5 shrink-0 text-[#8a968f] transition-transform ${open ? "rotate-180" : ""}`} />
                      </button>
                      {isOwner && <button onClick={() => deleteLesson(lesson.id)} title="Delete lesson" className="rounded-md p-2 text-[#8a968f] transition hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>}
                    </div>
                    {open && (
                      <div className="space-y-4 border-t border-[#eef1ee] bg-[#fafbfa] p-5">
                        {embed && <div className="aspect-video overflow-hidden rounded-xl bg-black"><iframe src={embed} title={lesson.title} className="h-full w-full" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div>}
                        {lesson.videoUrl && !embed && <a href={lesson.videoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-[#0c3b2e] px-4 py-2 text-[13.5px] font-medium text-white"><Video className="h-4 w-4" /> Watch video</a>}
                        {lesson.content ? <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#34423b]">{lesson.content}</p> : !lesson.videoUrl && !lesson.fileUrl && <p className="text-[14px] text-[#5d6b64]">No written content for this lesson.</p>}
                        {lesson.fileUrl && <div><p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[#8a968f]">Course material</p><FileLink path={lesson.fileUrl} name={lesson.fileName} /></div>}
                      </div>
                    )}
                  </div>
                );
              })}
              {lessons.length === 0 && <EmptyState icon={Layers} title="No lessons yet" text={isOwner ? "Add the first lesson to start building this course." : "Lessons will appear here soon."} />}
              {isOwner && (
                <Dialog open={showAddLesson} onOpenChange={setShowAddLesson}>
                  <DialogTrigger asChild><Button variant="outline" className="h-11 w-full border-dashed"><Plus className="mr-2 h-4 w-4" /> Add lesson</Button></DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle className="text-[18px]">Add a lesson</DialogTitle></DialogHeader>
                    <div className="mt-2 space-y-4">
                      <div className="space-y-1.5"><Label>Title</Label><Input value={lessonForm.title} onChange={(e) => setLessonForm((f) => ({ ...f, title: e.target.value }))} /></div>
                      <div className="space-y-1.5"><Label>Content</Label><Textarea value={lessonForm.content} onChange={(e) => setLessonForm((f) => ({ ...f, content: e.target.value }))} rows={6} /></div>
                      <div className="space-y-1.5"><Label>Video link (optional)</Label><Input value={lessonForm.videoUrl} onChange={(e) => setLessonForm((f) => ({ ...f, videoUrl: e.target.value }))} placeholder="YouTube, Vimeo or any link" /></div>
                      <div className="space-y-1.5"><Label>Course material (optional)</Label><FileAttach purpose="lesson" value={lessonFile} onChange={setLessonFile} label="Upload slides, notes or a document" /></div>
                      <Button onClick={addLesson} disabled={!lessonForm.title.trim()} className="h-11 w-full bg-[#FF6A2B] text-white hover:bg-[#f05d1d]">Add lesson</Button>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="assessments" className="mt-5">
          <div className="space-y-3">
            {assignments.map((a) => {
              const st = statusOf(a);
              return (
                <Link key={a.id} href={`/portal/assignments/${a.id}`}>
                  <div className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#e3e7e4] bg-white p-4 transition hover:shadow-md">
                    <div className="flex items-center gap-4">
                      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${a.type === "quiz" ? "bg-violet-50 text-violet-600" : "bg-blue-50 text-blue-600"}`}>
                        {a.type === "quiz" ? <FileQuestion className="h-5 w-5" /> : <ClipboardList className="h-5 w-5" />}
                      </span>
                      <div>
                        <h3 className="text-[15px] font-semibold text-[#0f1f18]">{a.title}</h3>
                        <p className="flex items-center gap-1.5 text-[12.5px] text-[#5d6b64]"><Clock className="h-3 w-3" /> {timeLabel(a)} · {a.totalPoints} pts</p>
                      </div>
                    </div>
                    <StatusPill status={st} />
                  </div>
                </Link>
              );
            })}
            {assignments.length === 0 && <EmptyState icon={ClipboardList} title="No assessments yet" text={isOwner ? "Create an assignment or quiz with a start and due date." : "Assignments and quizzes for this course will show here."} />}
            {isOwner && (
              <AssignmentFormDialog courseId={course.id} onCreated={() => reload().catch(console.error)}
                trigger={<Button variant="outline" className="h-11 w-full border-dashed"><Plus className="mr-2 h-4 w-4" /> New assignment or quiz</Button>} />
            )}
          </div>
        </TabsContent>

        {isOwner && (
          <TabsContent value="students" className="mt-5">
            {course.enrollments.length === 0 ? (
              <EmptyState icon={Users} title="No students enrolled yet" text="Students appear here once they enroll." />
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#e3e7e4] bg-white">
                {course.enrollments.map((e, i) => (
                  <div key={e.id} className={`flex items-center justify-between gap-3 p-4 ${i > 0 ? "border-t border-[#eef1ee]" : ""}`}>
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#eef1ee] text-[12px] font-semibold text-[#34423b]">{initials(e.student.firstName, e.student.lastName)}</span>
                      <div>
                        <p className="text-[14.5px] font-medium text-[#0f1f18]">{e.student.firstName} {e.student.lastName}</p>
                        <p className="text-[12.5px] text-[#5d6b64]">{e.student.email}</p>
                      </div>
                    </div>
                    <span className="text-[12.5px] text-[#8a968f]">Enrolled {fmtDay(e.enrolledAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
