import { useState, useEffect, useRef } from "react";
import { useAuth, apiFetch } from "../auth-context";
import { useParams, useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Video, ChevronLeft, Send, Play, Square, Plus, ExternalLink, Radio, CalendarClock, Clock, MessageCircle, Link2 } from "lucide-react";
import { PageHeader, EmptyState, LoadingBlock, fmtDate, initials, embedUrl, isDirectVideo, selectClass, toLocalInput } from "../components/shared";
import { useStaffCourses } from "../components/use-staff-courses";

interface VirtualClass {
  id: number; courseId: number; title: string; description: string | null;
  hostId: number; roomId: string; scheduledAt: string; endedAt: string | null;
  isLive: boolean; recordingUrl: string | null;
  host: { id: number; firstName: string; lastName: string };
  course: { id: number; title: string };
}

interface ChatMsg {
  id: number; classId: number; userId: number; message: string; createdAt: string;
  user: { id: number; firstName: string; lastName: string; avatar: string | null };
}

type Phase = "live" | "upcoming" | "past";

function phaseOf(c: VirtualClass): Phase {
  if (c.isLive) return "live";
  if (c.endedAt) return "past";
  return new Date(c.scheduledAt).getTime() > Date.now() - 3 * 3600 * 1000 ? "upcoming" : "past";
}

function DateTile({ iso, live }: { iso: string; live?: boolean }) {
  const d = new Date(iso);
  return (
    <div className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl ${live ? "bg-red-500 text-white" : "bg-[#0c3b2e]/8 text-[#0c3b2e]"}`} style={live ? undefined : { background: "rgba(12,59,46,0.08)" }}>
      <span className="text-[10.5px] font-semibold uppercase tracking-wide opacity-80">{d.toLocaleDateString("en-NG", { month: "short" })}</span>
      <span className="text-[20px] font-bold leading-none">{d.getDate()}</span>
    </div>
  );
}

function ScheduleClassDialog({ onCreated }: { onCreated: () => void }) {
  const { token } = useAuth();
  const { courses } = useStaffCourses();
  const fresh = () => { const d = new Date(Date.now() + 3600 * 1000); d.setMinutes(0, 0, 0); return { courseId: "", title: "", description: "", scheduledAt: toLocalInput(d) }; };
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(fresh);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    setError("");
    if (!form.courseId) { setError("Choose a course."); return; }
    if (!form.title.trim()) { setError("Add a title."); return; }
    const when = new Date(form.scheduledAt);
    if (isNaN(when.getTime())) { setError("Choose a date and time."); return; }
    setSaving(true);
    try {
      await apiFetch(`/courses/${form.courseId}/classes`, { method: "POST", token: token!, body: JSON.stringify({ title: form.title.trim(), description: form.description, scheduledAt: when.toISOString() }) });
      setOpen(false); setForm(fresh()); onCreated();
    } catch (err: any) { setError(err.message || "Could not schedule the class."); }
    setSaving(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setError(""); }}>
      <DialogTrigger asChild><Button className="h-10 bg-[#FF6A2B] text-white hover:bg-[#f05d1d]"><Plus className="mr-2 h-4 w-4" /> Schedule class</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle className="text-[18px]">Schedule a live class</DialogTitle></DialogHeader>
        <div className="mt-2 space-y-4">
          <div className="space-y-1.5"><Label>Course</Label>
            <select className={selectClass()} value={form.courseId} onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))}>
              <option value="">Select a course</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div className="space-y-1.5"><Label>Title</Label><Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Week 2: CSS layouts" /></div>
          <div className="space-y-1.5"><Label>Description (optional)</Label><Textarea rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></div>
          <div className="space-y-1.5"><Label>Date and time</Label><Input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))} /></div>
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
          <Button onClick={submit} disabled={saving} className="h-11 w-full bg-[#FF6A2B] text-white hover:bg-[#f05d1d]">{saving ? "Scheduling..." : "Schedule class"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ClassRow({ cls }: { cls: VirtualClass }) {
  const phase = phaseOf(cls);
  return (
    <Link href={`/portal/classes/${cls.id}`}>
      <div className={`group flex cursor-pointer flex-wrap items-center justify-between gap-4 rounded-xl border bg-white p-4 transition hover:shadow-md ${phase === "live" ? "border-red-200 ring-1 ring-red-100" : "border-[#e3e7e4]"}`}>
        <div className="flex min-w-0 items-center gap-4">
          <DateTile iso={cls.scheduledAt} live={phase === "live"} />
          <div className="min-w-0">
            <h3 className="truncate text-[15.5px] font-semibold text-[#0f1f18]">{cls.title}</h3>
            <p className="mt-0.5 text-[12.5px] text-[#5d6b64]">{cls.course.title} · {cls.host.firstName} {cls.host.lastName}</p>
            <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-[#8a968f]"><Clock className="h-3 w-3" /> {fmtDate(cls.scheduledAt)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {phase === "live" && <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-[12px] font-semibold text-red-600"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> LIVE</span>}
          {cls.recordingUrl && <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-700"><Video className="h-3.5 w-3.5" /> Recording</span>}
          <span className={`rounded-lg px-4 py-2 text-[13px] font-semibold ${phase === "live" ? "bg-red-500 text-white" : "bg-[#eef1ee] text-[#0f1f18] group-hover:bg-[#e3e7e4]"}`}>
            {phase === "live" ? "Join now" : phase === "upcoming" ? "Details" : cls.recordingUrl ? "Watch" : "View"}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ClassesPage() {
  const { token } = useAuth();
  const { canManage } = useStaffCourses();
  const [classes, setClasses] = useState<VirtualClass[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => apiFetch("/classes", { token: token! }).then(setClasses);
  useEffect(() => { load().catch(console.error).finally(() => setLoading(false)); /* eslint-disable-next-line */ }, [token]);

  if (loading) return <LoadingBlock />;

  const live = classes.filter((c) => phaseOf(c) === "live");
  const upcoming = classes.filter((c) => phaseOf(c) === "upcoming").sort((a, b) => +new Date(a.scheduledAt) - +new Date(b.scheduledAt));
  const past = classes.filter((c) => phaseOf(c) === "past");

  const Section = ({ title, icon: Icon, items, tone }: { title: string; icon: typeof Radio; items: VirtualClass[]; tone: string }) => items.length === 0 ? null : (
    <section className="mb-8">
      <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-[#0f1f18]"><Icon className={`h-4 w-4 ${tone}`} /> {title} <span className="text-[#8a968f]">{items.length}</span></h2>
      <div className="space-y-3">{items.map((c) => <ClassRow key={c.id} cls={c} />)}</div>
    </section>
  );

  return (
    <div>
      <PageHeader title="Virtual classes" subtitle="Join live sessions, chat with your class and watch recordings." action={canManage && <ScheduleClassDialog onCreated={() => load().catch(console.error)} />} />
      {classes.length === 0 ? (
        <EmptyState icon={Video} title="No classes scheduled yet" text={canManage ? "Schedule your first live class for one of your courses." : "Live classes will appear here once they are scheduled."} />
      ) : (
        <>
          <Section title="Live now" icon={Radio} items={live} tone="text-red-500" />
          <Section title="Upcoming" icon={CalendarClock} items={upcoming} tone="text-[#FF6A2B]" />
          <Section title="Past classes and recordings" icon={Video} items={past} tone="text-[#5d6b64]" />
        </>
      )}
    </div>
  );
}

export function ClassDetailPage() {
  const { user, token } = useAuth();
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [cls, setCls] = useState<VirtualClass | null>(null);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [recording, setRecording] = useState("");
  const [saving, setSaving] = useState(false);
  const chatBox = useRef<HTMLDivElement>(null);
  const lastCount = useRef(0);

  const canControl = !!user && !!cls && (cls.hostId === user.id || ["admin", "super_admin"].includes(user.role));

  async function loadClass() {
    const all: VirtualClass[] = await apiFetch("/classes", { token: token! });
    const found = all.find((c) => c.id === Number(params.id)) || null;
    setCls(found);
    return found;
  }
  const loadChat = async () => setChat(await apiFetch(`/classes/${params.id}/chat`, { token: token! }));

  useEffect(() => {
    Promise.all([loadClass(), loadChat()]).catch(console.error).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, token]);

  useEffect(() => {
    if (!cls?.isLive) return;
    const t = setInterval(() => { loadChat().catch(() => {}); }, 5000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cls?.isLive, params.id, token]);

  useEffect(() => {
    if (chat.length > lastCount.current && chatBox.current) chatBox.current.scrollTop = chatBox.current.scrollHeight;
    lastCount.current = chat.length;
  }, [chat]);

  async function sendMessage() {
    const text = msg.trim();
    if (!text) return;
    setMsg("");
    try { await apiFetch(`/classes/${params.id}/chat`, { method: "POST", body: JSON.stringify({ message: text }), token: token! }); await loadChat(); }
    catch { setMsg(text); }
  }

  async function update(body: Record<string, unknown>) {
    try { await apiFetch(`/classes/${params.id}`, { method: "PUT", body: JSON.stringify(body), token: token! }); await loadClass(); }
    catch (err: any) { alert(err.message); }
  }

  async function saveRecording() {
    setSaving(true);
    await update({ recordingUrl: recording.trim() });
    setSaving(false); setRecording("");
  }

  if (loading) return <LoadingBlock />;
  if (!cls) return <EmptyState icon={Video} title="Class not found" action={<Button variant="outline" onClick={() => navigate("/portal/classes")}>Back to classes</Button>} />;

  const phase = phaseOf(cls);
  const name = user ? `${user.firstName} ${user.lastName}` : "Guest";
  const jitsi = `https://meet.jit.si/${cls.roomId}#userInfo.displayName=%22${encodeURIComponent(name)}%22&config.prejoinPageEnabled=false`;
  const rec = cls.recordingUrl;
  const recEmbed = rec ? embedUrl(rec) : null;

  return (
    <div>
      <button onClick={() => navigate("/portal/classes")} className="mb-4 flex items-center gap-1 text-[13.5px] text-[#5d6b64] transition hover:text-[#0f1f18]"><ChevronLeft className="h-4 w-4" /> All classes</button>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#e3e7e4] bg-white p-6">
        <div className="flex items-start gap-4">
          <DateTile iso={cls.scheduledAt} live={phase === "live"} />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] font-bold leading-tight tracking-tight text-[#0f1f18]">{cls.title}</h1>
              {phase === "live" && <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-[12px] font-semibold text-red-600"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> LIVE</span>}
            </div>
            <p className="mt-1.5 text-[14px] text-[#5d6b64]">{cls.course.title} · Hosted by {cls.host.firstName} {cls.host.lastName} · {fmtDate(cls.scheduledAt)}</p>
            {cls.description && <p className="mt-2 max-w-2xl text-[14px] text-[#34423b]">{cls.description}</p>}
          </div>
        </div>
        {canControl && !cls.endedAt && (
          <Button onClick={() => update(cls.isLive ? { isLive: false, endedAt: new Date().toISOString() } : { isLive: true })}
            className={`h-10 ${cls.isLive ? "bg-red-600 text-white hover:bg-red-700" : "bg-[#0c3b2e] text-white hover:bg-[#0a3026]"}`}>
            {cls.isLive ? <><Square className="mr-2 h-4 w-4" /> End class</> : <><Play className="mr-2 h-4 w-4" /> Start class</>}
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {cls.isLive ? (
            <div className="overflow-hidden rounded-2xl border border-[#e3e7e4] bg-black">
              <iframe src={jitsi} title={cls.title} className="h-[520px] w-full" allow="camera; microphone; fullscreen; display-capture; autoplay" />
              <div className="flex items-center justify-between bg-[#0c3b2e] px-4 py-2.5 text-[12.5px] text-white/80">
                <span>Having trouble? Open the room in its own tab.</span>
                <a href={jitsi} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-white hover:underline"><ExternalLink className="h-3.5 w-3.5" /> Open room</a>
              </div>
            </div>
          ) : rec ? (
            <div className="overflow-hidden rounded-2xl border border-[#e3e7e4] bg-white">
              <div className="border-b border-[#eef1ee] px-5 py-3 text-[14px] font-semibold text-[#0f1f18]">Recording</div>
              <div className="p-4">
                {isDirectVideo(rec) ? <video src={rec} controls className="w-full rounded-xl bg-black" />
                  : recEmbed ? <div className="aspect-video overflow-hidden rounded-xl bg-black"><iframe src={recEmbed} title="Recording" className="h-full w-full" allowFullScreen /></div>
                  : <a href={rec} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-[#0c3b2e] px-4 py-2.5 text-[14px] font-medium text-white"><ExternalLink className="h-4 w-4" /> Open recording</a>}
              </div>
            </div>
          ) : (
            <EmptyState icon={Video} title={phase === "upcoming" ? "This class has not started" : "No recording available"}
              text={phase === "upcoming" ? `It is scheduled for ${fmtDate(cls.scheduledAt)}. The video room opens when the host starts the class.` : "The host has not added a recording for this class yet."} />
          )}

          {canControl && !cls.isLive && (
            <div className="rounded-2xl border border-[#e3e7e4] bg-white p-5">
              <h2 className="flex items-center gap-2 text-[14.5px] font-semibold text-[#0f1f18]"><Link2 className="h-4 w-4 text-[#FF6A2B]" /> Recording link</h2>
              <p className="mt-1 text-[13px] text-[#5d6b64]">After the class, paste the link to the recording (YouTube, Vimeo, Google Drive or a video file) so students can watch it here.</p>
              <div className="mt-3 flex gap-2">
                <Input value={recording} onChange={(e) => setRecording(e.target.value)} placeholder={rec ? "Replace the current link" : "https://..."} />
                <Button onClick={saveRecording} disabled={!recording.trim() || saving} className="bg-[#0c3b2e] text-white hover:bg-[#0a3026]">{saving ? "Saving..." : "Save"}</Button>
              </div>
            </div>
          )}
        </div>

        <aside className="flex h-[560px] flex-col overflow-hidden rounded-2xl border border-[#e3e7e4] bg-white">
          <div className="flex items-center gap-2 border-b border-[#eef1ee] px-5 py-3.5 text-[14.5px] font-semibold text-[#0f1f18]"><MessageCircle className="h-4 w-4 text-[#FF6A2B]" /> Class chat <span className="text-[#8a968f]">{chat.length}</span></div>
          <div ref={chatBox} className="flex-1 space-y-3 overflow-y-auto bg-[#fafbfa] p-4">
            {chat.length === 0 && <p className="pt-8 text-center text-[13.5px] text-[#8a968f]">No messages yet. Say hello!</p>}
            {chat.map((m) => {
              const mine = m.userId === user?.id;
              return (
                <div key={m.id} className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0c3b2e] text-[10.5px] font-semibold text-white">{initials(m.user.firstName, m.user.lastName)}</span>
                  <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-[13.5px] ${mine ? "rounded-br-sm bg-[#FF6A2B] text-white" : "rounded-bl-sm border border-[#e3e7e4] bg-white text-[#0f1f18]"}`}>
                    {!mine && <p className="mb-0.5 text-[11.5px] font-semibold text-[#0c3b2e]">{m.user.firstName} {m.user.lastName}</p>}
                    <p className="whitespace-pre-wrap break-words">{m.message}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex gap-2 border-t border-[#eef1ee] p-3">
            <Input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Type a message..." onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} />
            <Button onClick={sendMessage} disabled={!msg.trim()} className="bg-[#FF6A2B] px-3 text-white hover:bg-[#f05d1d]" aria-label="Send"><Send className="h-4 w-4" /></Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
