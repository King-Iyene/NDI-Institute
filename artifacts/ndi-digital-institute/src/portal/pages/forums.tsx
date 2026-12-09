import { useState, useEffect, useMemo } from "react";
import { useAuth, apiFetch } from "../auth-context";
import { useParams, useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MessageSquare, ChevronLeft, Send, Trash2, Reply, Plus, Search, BookOpen, Users } from "lucide-react";
import { PageHeader, EmptyState, LoadingBlock, initials, ago, selectClass } from "../components/shared";
import { useStaffCourses } from "../components/use-staff-courses";
import { FileAttach, FileLink, type UploadedFile } from "../components/file-upload";

interface Forum {
  id: number; courseId: number; courseName: string; title: string; description: string | null;
  createdBy: { id: number; firstName: string; lastName: string };
  postCount: number; createdAt: string;
}

interface Post {
  id: number; forumId: number; authorId: number; parentId: number | null;
  content: string; fileUrl: string | null; fileName: string | null; createdAt: string;
  author: { id: number; firstName: string; lastName: string; avatar: string | null };
}

async function loadForums(token: string): Promise<Forum[]> {
  const courses: { id: number; title: string }[] = await apiFetch("/courses", { token });
  const lists = await Promise.all(courses.map((c) =>
    apiFetch(`/courses/${c.id}/forums`, { token }).then((f: any[]) => f.map((x) => ({ ...x, courseName: c.title }))).catch(() => [])));
  return (lists.flat() as Forum[]).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

function Avatar({ first, last, size = 36 }: { first: string; last: string; size?: number }) {
  return <span style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center rounded-full bg-[#0c3b2e] text-[12px] font-semibold text-white">{initials(first, last)}</span>;
}

function NewForumDialog({ onCreated }: { onCreated: () => void }) {
  const { token } = useAuth();
  const { courses } = useStaffCourses();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ courseId: "", title: "", description: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    setError("");
    if (!form.courseId) { setError("Choose a course."); return; }
    if (!form.title.trim()) { setError("Add a title."); return; }
    setSaving(true);
    try {
      await apiFetch(`/courses/${form.courseId}/forums`, { method: "POST", token: token!, body: JSON.stringify({ title: form.title.trim(), description: form.description }) });
      setOpen(false); setForm({ courseId: "", title: "", description: "" }); onCreated();
    } catch (err: any) { setError(err.message || "Could not create the forum."); }
    setSaving(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setError(""); }}>
      <DialogTrigger asChild><Button className="h-10 bg-[#FF6A2B] text-white hover:bg-[#f05d1d]"><Plus className="mr-2 h-4 w-4" /> New forum</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle className="text-[18px]">Start a forum</DialogTitle></DialogHeader>
        <div className="mt-2 space-y-4">
          <div className="space-y-1.5"><Label>Course</Label>
            <select className={selectClass()} value={form.courseId} onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))}>
              <option value="">Select a course</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div className="space-y-1.5"><Label>Title</Label><Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Questions about week 1" /></div>
          <div className="space-y-1.5"><Label>Description (optional)</Label><Textarea rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="What is this forum for?" /></div>
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
          <Button onClick={submit} disabled={saving} className="h-11 w-full bg-[#FF6A2B] text-white hover:bg-[#f05d1d]">{saving ? "Creating..." : "Create forum"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ForumsPage() {
  const { token } = useAuth();
  const { canManage } = useStaffCourses();
  const [forums, setForums] = useState<Forum[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  const load = () => loadForums(token!).then(setForums);
  useEffect(() => { load().catch(console.error).finally(() => setLoading(false)); /* eslint-disable-next-line */ }, [token]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return forums.filter((f) => !q || f.title.toLowerCase().includes(q) || f.courseName.toLowerCase().includes(q));
  }, [forums, query]);

  if (loading) return <LoadingBlock label="Loading forums..." />;

  return (
    <div>
      <PageHeader title="Forums" subtitle="Ask questions, share ideas and help each other learn." action={canManage && <NewForumDialog onCreated={() => load().catch(console.error)} />} />

      {forums.length > 0 && (
        <div className="relative mb-6 max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a968f]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search forums"
            className="h-10 w-full rounded-lg border border-[#d5dbd7] bg-white pl-10 pr-3 text-[14px] outline-none transition placeholder:text-[#a3ada7] focus:border-[#FF6A2B] focus:ring-4 focus:ring-[#FF6A2B]/10" />
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState icon={MessageSquare} title={forums.length === 0 ? "No forums yet" : "No forums match your search"}
          text={forums.length === 0 ? (canManage ? "Start a forum so your students can ask and answer questions." : "Forums created by your teachers will appear here.") : undefined} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((f) => (
            <Link key={f.id} href={`/portal/forums/${f.id}`}>
              <article className="group flex h-full cursor-pointer flex-col rounded-2xl border border-[#e3e7e4] bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><MessageSquare className="h-5 w-5" /></span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef1ee] px-3 py-1 text-[12px] font-semibold text-[#34423b]"><MessageSquare className="h-3 w-3" /> {f.postCount}</span>
                </div>
                <h3 className="mt-4 text-[16.5px] font-semibold leading-snug text-[#0f1f18] group-hover:text-[#0c3b2e]">{f.title}</h3>
                <p className="mt-1.5 line-clamp-2 min-h-[40px] text-[13.5px] leading-relaxed text-[#5d6b64]">{f.description || "Join the discussion."}</p>
                <div className="mt-4 flex items-center justify-between border-t border-[#eef1ee] pt-4 text-[12.5px] text-[#5d6b64]">
                  <span className="inline-flex min-w-0 items-center gap-1.5"><BookOpen className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{f.courseName}</span></span>
                  <span className="shrink-0">{f.createdBy.firstName} {f.createdBy.lastName} · {ago(f.createdAt)}</span>
                </div>
              </article>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function ForumDetailPage() {
  const { user, token } = useAuth();
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [forum, setForum] = useState<Forum | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [postFile, setPostFile] = useState<UploadedFile | null>(null);
  const [replyFile, setReplyFile] = useState<UploadedFile | null>(null);

  const isAdmin = !!user && ["admin", "super_admin"].includes(user.role);
  const loadPosts = async () => setPosts(await apiFetch(`/forums/${params.id}/posts`, { token: token! }));

  useEffect(() => {
    Promise.all([
      loadForums(token!).then((all) => setForum(all.find((f) => f.id === Number(params.id)) || null)),
      loadPosts(),
    ]).catch(console.error).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, token]);

  async function send(text: string, parentId: number | null, file: UploadedFile | null) {
    if (!text.trim() && !file) return;
    setPosting(true);
    try {
      await apiFetch(`/forums/${params.id}/posts`, { method: "POST", body: JSON.stringify({ content: text.trim(), parentId, fileUrl: file?.path, fileName: file?.name }), token: token! });
      await loadPosts();
      if (parentId) { setReplyText(""); setReplyFile(null); setReplyTo(null); } else { setContent(""); setPostFile(null); }
    } catch (err: any) { alert(err.message); }
    setPosting(false);
  }

  async function remove(postId: number) {
    if (!confirm("Delete this post?")) return;
    try { await apiFetch(`/forums/posts/${postId}`, { method: "DELETE", token: token! }); await loadPosts(); }
    catch (err: any) { alert(err.message); }
  }

  if (loading) return <LoadingBlock />;

  const top = posts.filter((p) => !p.parentId).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const repliesOf = (id: number) => posts.filter((p) => p.parentId === id).sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
  const canDelete = (p: Post) => p.authorId === user?.id || isAdmin;

  return (
    <div>
      <button onClick={() => navigate("/portal/forums")} className="mb-4 flex items-center gap-1 text-[13.5px] text-[#5d6b64] transition hover:text-[#0f1f18]"><ChevronLeft className="h-4 w-4" /> All forums</button>

      <div className="mb-6 rounded-2xl border border-[#e3e7e4] bg-white p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><MessageSquare className="h-6 w-6" /></span>
          <div>
            <h1 className="text-[24px] font-bold leading-tight tracking-tight text-[#0f1f18]">{forum?.title ?? "Forum discussion"}</h1>
            {forum?.description && <p className="mt-1.5 max-w-2xl text-[14.5px] text-[#34423b]">{forum.description}</p>}
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#5d6b64]">
              {forum && <span className="inline-flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5" /> {forum.courseName}</span>}
              {forum && <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> Started by {forum.createdBy.firstName} {forum.createdBy.lastName}</span>}
              <span>{posts.length} {posts.length === 1 ? "post" : "posts"}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="mb-6 flex gap-3 rounded-2xl border border-[#e3e7e4] bg-white p-4">
        {user && <Avatar first={user.firstName} last={user.lastName} />}
        <div className="flex-1">
          <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Share your thoughts or ask a question..." rows={3} className="resize-none border-[#d5dbd7] text-[14.5px]" />
          <div className="mt-3"><FileAttach purpose="forum" value={postFile} onChange={setPostFile} disabled={posting} /></div>
          <div className="mt-2 flex justify-end">
            <Button onClick={() => send(content, null, postFile)} disabled={(!content.trim() && !postFile) || posting} className="h-9 bg-[#FF6A2B] px-4 text-white hover:bg-[#f05d1d]"><Send className="mr-2 h-4 w-4" /> Post</Button>
          </div>
        </div>
      </div>

      {top.length === 0 ? (
        <EmptyState icon={MessageSquare} title="No posts yet" text="Be the first to start the discussion." />
      ) : (
        <div className="space-y-4">
          {top.map((p) => {
            const replies = repliesOf(p.id);
            return (
              <article key={p.id} className="rounded-2xl border border-[#e3e7e4] bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar first={p.author.firstName} last={p.author.lastName} />
                    <div><p className="text-[14.5px] font-semibold text-[#0f1f18]">{p.author.firstName} {p.author.lastName}</p><p className="text-[12px] text-[#8a968f]">{ago(p.createdAt)}</p></div>
                  </div>
                  {canDelete(p) && <button onClick={() => remove(p.id)} title="Delete post" className="rounded-md p-2 text-[#8a968f] transition hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>}
                </div>
                {p.content && <p className="mt-3 whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#34423b]">{p.content}</p>}
                {p.fileUrl && <div className="mt-3"><FileLink path={p.fileUrl} name={p.fileName} /></div>}

                <div className="mt-3 flex items-center gap-4 border-t border-[#eef1ee] pt-3 text-[13px]">
                  <button onClick={() => { setReplyTo(replyTo === p.id ? null : p.id); setReplyText(""); setReplyFile(null); }} className="inline-flex items-center gap-1.5 font-medium text-[#5d6b64] transition hover:text-[#FF6A2B]"><Reply className="h-3.5 w-3.5" /> Reply</button>
                  {replies.length > 0 && <span className="text-[#8a968f]">{replies.length} {replies.length === 1 ? "reply" : "replies"}</span>}
                </div>

                {(replies.length > 0 || replyTo === p.id) && (
                  <div className="mt-4 space-y-4 border-l-2 border-[#eef1ee] pl-4">
                    {replies.map((r) => (
                      <div key={r.id} className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <Avatar first={r.author.firstName} last={r.author.lastName} size={30} />
                          <div>
                            <p className="text-[13.5px]"><span className="font-semibold text-[#0f1f18]">{r.author.firstName} {r.author.lastName}</span> <span className="ml-1.5 text-[12px] text-[#8a968f]">{ago(r.createdAt)}</span></p>
                            {r.content && <p className="mt-0.5 whitespace-pre-wrap text-[14px] leading-relaxed text-[#34423b]">{r.content}</p>}
                            {r.fileUrl && <div className="mt-1.5"><FileLink path={r.fileUrl} name={r.fileName} /></div>}
                          </div>
                        </div>
                        {canDelete(r) && <button onClick={() => remove(r.id)} title="Delete reply" className="rounded-md p-1.5 text-[#8a968f] transition hover:bg-red-50 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>}
                      </div>
                    ))}
                    {replyTo === p.id && (
                      <div className="space-y-2">
                        <div className="flex items-start gap-2">
                          <Textarea autoFocus value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder={`Reply to ${p.author.firstName}...`} rows={2} className="resize-none border-[#d5dbd7] text-[14px]" />
                          <Button onClick={() => send(replyText, p.id, replyFile)} disabled={(!replyText.trim() && !replyFile) || posting} className="bg-[#FF6A2B] px-3 text-white hover:bg-[#f05d1d]" aria-label="Send reply"><Send className="h-4 w-4" /></Button>
                        </div>
                        <FileAttach purpose="forum" value={replyFile} onChange={setReplyFile} disabled={posting} label="Attach a file to your reply" />
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
