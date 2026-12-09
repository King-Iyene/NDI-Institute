import type { ReactNode, ElementType } from "react";

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#0f1f18]">{title}</h1>
        {subtitle && <p className="mt-1 text-[14.5px] text-[#5d6b64]">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: ElementType; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#d5dbd7] bg-white px-6 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef1ee]">
        <Icon className="h-7 w-7 text-[#5d6b64]" />
      </div>
      <h3 className="mt-4 text-[16px] font-semibold text-[#0f1f18]">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-[14px] text-[#5d6b64]">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingBlock({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-3">
      <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#FF6A2B] border-t-transparent" />
      <p className="text-[13.5px] text-[#5d6b64]">{label}</p>
    </div>
  );
}

const gradients = [
  "from-[#0c3b2e] to-[#1a7a5c]",
  "from-[#1e3a8a] to-[#3b82f6]",
  "from-[#9a3412] to-[#FF6A2B]",
  "from-[#4c1d95] to-[#8b5cf6]",
  "from-[#134e4a] to-[#14b8a6]",
  "from-[#831843] to-[#ec4899]",
];

export function courseGradient(id: number) {
  return gradients[Math.abs(id) % gradients.length];
}

export function initials(first?: string, last?: string) {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase();
}

export function fmtDate(d: string | Date) {
  return new Date(d).toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function fmtDay(d: string | Date) {
  return new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

export type AssignmentStatusKey = "open" | "upcoming" | "closed";

export interface Timed { startDate: string; dueDate: string }

export function statusOf(a: Timed): AssignmentStatusKey {
  const now = Date.now();
  if (now < new Date(a.startDate).getTime()) return "upcoming";
  if (now > new Date(a.dueDate).getTime()) return "closed";
  return "open";
}

export const statusStyle: Record<AssignmentStatusKey, { label: string; pill: string; bar: string }> = {
  open: { label: "Open", pill: "bg-emerald-50 text-emerald-700 ring-emerald-200", bar: "bg-emerald-500" },
  upcoming: { label: "Upcoming", pill: "bg-amber-50 text-amber-700 ring-amber-200", bar: "bg-amber-400" },
  closed: { label: "Closed", pill: "bg-slate-100 text-slate-600 ring-slate-200", bar: "bg-slate-300" },
};

function span(ms: number) {
  const mins = Math.max(1, Math.round(ms / 60000));
  if (mins < 60) return `${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"}`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
}

export function timeLabel(a: Timed) {
  const now = Date.now();
  const s = new Date(a.startDate).getTime();
  const d = new Date(a.dueDate).getTime();
  if (now < s) return `Opens in ${span(s - now)}`;
  if (now > d) return `Closed ${span(now - d)} ago`;
  return `Due in ${span(d - now)}`;
}

export function StatusPill({ status }: { status: AssignmentStatusKey }) {
  const st = statusStyle[status];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ring-1 ring-inset ${st.pill}`}>{st.label}</span>;
}

export function embedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com") && u.searchParams.get("v")) return `https://www.youtube.com/embed/${u.searchParams.get("v")}`;
    if (u.hostname === "youtu.be") return `https://www.youtube.com/embed${u.pathname}`;
    if (u.hostname.includes("vimeo.com")) return `https://player.vimeo.com/video${u.pathname}`;
    if (u.hostname === "drive.google.com") {
      const m = u.pathname.match(/\/file\/d\/([^/]+)/);
      if (m) return `https://drive.google.com/file/d/${m[1]}/preview`;
    }
  } catch {}
  return null;
}

export function isDirectVideo(url: string) {
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url);
}

export interface StaffCourse { id: number; title: string }

export function selectClass() {
  return "h-10 w-full rounded-md border border-[#d5dbd7] bg-white px-3 text-sm outline-none focus:border-[#FF6A2B] focus:ring-4 focus:ring-[#FF6A2B]/10";
}

export function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ago(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.round(ms / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return fmtDay(iso);
}
