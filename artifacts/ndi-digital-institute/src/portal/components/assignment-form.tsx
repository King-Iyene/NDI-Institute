import { useState, type ReactNode } from "react";
import { apiFetch, useAuth } from "../auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ClipboardList, FileQuestion } from "lucide-react";

export interface CourseOption { id: number; title: string }

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function defaults(courseId?: number) {
  const start = new Date(); start.setSeconds(0, 0);
  const due = new Date(start.getTime() + 7 * 24 * 3600 * 1000);
  return { type: "assignment" as "assignment" | "quiz", courseId: courseId ? String(courseId) : "", title: "", description: "", startDate: toLocalInput(start), dueDate: toLocalInput(due), totalPoints: "100" };
}

export function AssignmentFormDialog({ courses, courseId, trigger, onCreated }: {
  courses?: CourseOption[]; courseId?: number; trigger: ReactNode; onCreated: () => void;
}) {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => defaults(courseId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (k: keyof ReturnType<typeof defaults>, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    setError("");
    const cid = courseId ?? Number(form.courseId);
    if (!cid) { setError("Choose a course."); return; }
    if (!form.title.trim()) { setError("Add a title."); return; }
    const start = new Date(form.startDate); const due = new Date(form.dueDate);
    if (isNaN(start.getTime()) || isNaN(due.getTime())) { setError("Set both a start and a due date."); return; }
    if (due <= start) { setError("The due date must be after the start date."); return; }
    setSaving(true);
    try {
      await apiFetch(`/courses/${cid}/assignments`, {
        method: "POST", token: token!,
        body: JSON.stringify({ title: form.title.trim(), description: form.description, type: form.type, startDate: start.toISOString(), dueDate: due.toISOString(), totalPoints: Number(form.totalPoints) || 100 }),
      });
      setOpen(false);
      setForm(defaults(courseId));
      onCreated();
    } catch (err: any) { setError(err.message || "Could not create. Please try again."); }
    setSaving(false);
  }

  const types = [
    { key: "assignment" as const, label: "Assignment", icon: ClipboardList },
    { key: "quiz" as const, label: "Quiz", icon: FileQuestion },
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setError(""); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle className="text-[18px]">Create assignment or quiz</DialogTitle></DialogHeader>
        <div className="mt-2 space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#eef1ee] p-1">
            {types.map((t) => (
              <button key={t.key} type="button" onClick={() => set("type", t.key)}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-[13.5px] font-medium transition ${form.type === t.key ? "bg-white text-[#0f1f18] shadow-sm" : "text-[#5d6b64] hover:text-[#0f1f18]"}`}>
                <t.icon size={16} /> {t.label}
              </button>
            ))}
          </div>

          {!courseId && (
            <div className="space-y-1.5">
              <Label>Course</Label>
              <select value={form.courseId} onChange={(e) => set("courseId", e.target.value)}
                className="h-10 w-full rounded-md border border-[#d5dbd7] bg-white px-3 text-sm outline-none focus:border-[#FF6A2B] focus:ring-4 focus:ring-[#FF6A2B]/10">
                <option value="">Select a course</option>
                {(courses ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
          )}

          <div className="space-y-1.5"><Label>Title</Label><Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Build a landing page" /></div>
          <div className="space-y-1.5"><Label>Instructions</Label><Textarea rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="What should students do?" /></div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Opens</Label><Input type="datetime-local" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Due</Label><Input type="datetime-local" value={form.dueDate} onChange={(e) => set("dueDate", e.target.value)} /></div>
          </div>
          <div className="space-y-1.5"><Label>Total points</Label><Input type="number" min={1} value={form.totalPoints} onChange={(e) => set("totalPoints", e.target.value)} /></div>
          <p className="text-[12.5px] text-[#5d6b64]">Students can only submit between the open and due dates.</p>

          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
          <Button onClick={submit} disabled={saving} className="h-11 w-full bg-[#FF6A2B] text-white hover:bg-[#f05d1d]">{saving ? "Creating..." : "Create"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
