import { useState, useEffect, useMemo } from "react";
import { useAuth, apiFetch } from "../auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Users, Plus, Search, Shield, Trash2, MoreHorizontal, GraduationCap, UserCog, Crown, MailPlus, KeyRound, Copy, CheckCircle2, AlertTriangle, X } from "lucide-react";
import { PageHeader, EmptyState, LoadingBlock, initials, fmtDay, selectClass } from "../components/shared";

type Role = "student" | "teacher" | "admin" | "super_admin";

interface UserRow {
  id: number; email: string; firstName: string; lastName: string;
  role: Role; avatar: string | null; phone: string | null; createdAt: string | null;
}

const roleLabels: Record<Role, string> = { student: "Student", teacher: "Teacher", admin: "Admin", super_admin: "Super Admin" };
const rolePill: Record<Role, string> = {
  student: "bg-slate-100 text-slate-700 ring-slate-200",
  teacher: "bg-blue-50 text-blue-700 ring-blue-200",
  admin: "bg-violet-50 text-violet-700 ring-violet-200",
  super_admin: "bg-orange-50 text-[#c2410c] ring-orange-200",
};

export function UsersPage() {
  const { user, token } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "student" | "teacher" | "admin">("all");
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ email: "", firstName: "", lastName: "", role: "student" as Role });
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<{ email: string; role: Role; emailSent: boolean; emailError?: string; tempPassword?: string; setupUrl?: string } | null>(null);
  const [notice, setNotice] = useState<{ kind: "success" | "warn"; text: string; secret?: string } | null>(null);
  const [editingRole, setEditingRole] = useState<{ id: number; name: string; role: Role } | null>(null);

  const isSuperAdmin = user?.role === "super_admin";
  const isAdmin = user?.role === "admin";
  const reload = async () => setUsers(await apiFetch("/users", { token: token! }));

  useEffect(() => { reload().catch(console.error).finally(() => setLoading(false)); /* eslint-disable-next-line */ }, [token]);

  async function createUser() {
    setCreateError(""); setCreating(true);
    try {
      const role = isSuperAdmin ? createForm.role : "student";
      const res = await apiFetch("/users", { method: "POST", body: JSON.stringify({ ...createForm, role }), token: token! });
      await reload();
      setCreated({ email: res.user.email, role, emailSent: res.emailSent, emailError: res.emailError, tempPassword: res.tempPassword, setupUrl: res.setupUrl });
    } catch (err: any) { setCreateError(err.message || "Could not create the user."); }
    setCreating(false);
  }

  function closeCreate() {
    setShowCreate(false); setCreated(null); setCreateError("");
    setCreateForm({ email: "", firstName: "", lastName: "", role: "student" });
  }

  async function sendPasswordLink(u: UserRow) {
    try {
      const res = await apiFetch(`/users/${u.id}/password-link`, { method: "POST", body: JSON.stringify({}), token: token! });
      setNotice(res.emailSent
        ? { kind: "success", text: `A password link was emailed to ${u.email}.` }
        : { kind: "warn", text: `The email could not be sent to ${u.email}${res.emailError ? ` (${res.emailError})` : ""}. Share this link with them yourself. It works once for 7 days.`, secret: res.setupUrl });
    } catch (err: any) { alert(err.message); }
  }

  async function updateRole() {
    if (!editingRole) return;
    try {
      await apiFetch(`/users/${editingRole.id}/role`, { method: "PUT", body: JSON.stringify({ role: editingRole.role }), token: token! });
      await reload(); setEditingRole(null);
    } catch (err: any) { alert(err.message); }
  }

  async function deleteUser(u: UserRow) {
    if (!confirm(`Delete ${u.firstName} ${u.lastName}? This cannot be undone.`)) return;
    try { await apiFetch(`/users/${u.id}`, { method: "DELETE", token: token! }); setUsers((prev) => prev.filter((x) => x.id !== u.id)); }
    catch (err: any) { alert(err.message); }
  }

  const counts = useMemo(() => ({
    all: users.length,
    student: users.filter((u) => u.role === "student").length,
    teacher: users.filter((u) => u.role === "teacher").length,
    admin: users.filter((u) => u.role === "admin" || u.role === "super_admin").length,
  }), [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) =>
      (roleFilter === "all" || (roleFilter === "admin" ? u.role === "admin" || u.role === "super_admin" : u.role === roleFilter)) &&
      (!q || `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q)));
  }, [users, search, roleFilter]);

  if (loading) return <LoadingBlock />;

  const stats = [
    { label: "Total users", value: counts.all, icon: Users, tone: "bg-blue-50 text-blue-600" },
    { label: "Students", value: counts.student, icon: GraduationCap, tone: "bg-emerald-50 text-emerald-600" },
    { label: "Teachers", value: counts.teacher, icon: UserCog, tone: "bg-orange-50 text-[#FF6A2B]" },
    { label: "Admins", value: counts.admin, icon: Crown, tone: "bg-violet-50 text-violet-600" },
  ];

  const chips: { key: typeof roleFilter; label: string }[] = [
    { key: "all", label: "All" }, { key: "student", label: "Students" }, { key: "teacher", label: "Teachers" }, { key: "admin", label: "Admins" },
  ];

  const createDisabled = !createForm.email || !createForm.firstName || !createForm.lastName || creating;
  const effectiveRole: Role = isSuperAdmin ? createForm.role : "student";

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Manage who can access the portal and what they can do."
        action={
          <Dialog open={showCreate} onOpenChange={(o) => { if (o) setShowCreate(true); else closeCreate(); }}>
            <DialogTrigger asChild><Button className="h-10 bg-[#FF6A2B] text-white hover:bg-[#f05d1d]"><Plus className="mr-2 h-4 w-4" /> Add user</Button></DialogTrigger>
            <DialogContent>
              {created ? (
                <div className="space-y-4">
                  <DialogHeader><DialogTitle className="flex items-center gap-2 text-[18px]">{created.emailSent ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <AlertTriangle className="h-5 w-5 text-amber-600" />} {created.emailSent ? "Account created" : "Account created, email not sent"}</DialogTitle></DialogHeader>
                  {created.emailSent ? (
                    <p className="text-[14px] leading-relaxed text-[#34423b]">
                      {created.role === "student"
                        ? <>We emailed <strong>{created.email}</strong> their login email and a generated password.</>
                        : <>We emailed <strong>{created.email}</strong> an invitation with a button to create their own password. The link works for 7 days.</>}
                    </p>
                  ) : (
                    <div className="space-y-3 text-[14px] leading-relaxed text-[#34423b]">
                      <p>The email could not be sent{created.emailError ? ` (${created.emailError})` : ""}. The account exists, so share these details with them privately:</p>
                      <div className="break-all rounded-lg bg-[#f5f6f4] p-3 font-mono text-[13px] text-[#0f1f18]">
                        {created.tempPassword ? <>Email: {created.email}<br />Password: {created.tempPassword}</> : created.setupUrl}
                      </div>
                      <p className="text-[12.5px] text-[#5d6b64]">{created.tempPassword ? "This password is shown only once." : "This link works once for 7 days."}</p>
                    </div>
                  )}
                  <Button onClick={closeCreate} className="h-11 w-full bg-[#0c3b2e] text-white hover:bg-[#0a3026]">Done</Button>
                </div>
              ) : (
                <>
                  <DialogHeader><DialogTitle className="text-[18px]">Add a user</DialogTitle></DialogHeader>
                  <div className="mt-2 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5"><Label>First name</Label><Input value={createForm.firstName} onChange={(e) => setCreateForm((f) => ({ ...f, firstName: e.target.value }))} /></div>
                      <div className="space-y-1.5"><Label>Last name</Label><Input value={createForm.lastName} onChange={(e) => setCreateForm((f) => ({ ...f, lastName: e.target.value }))} /></div>
                    </div>
                    <div className="space-y-1.5"><Label>Email</Label><Input type="email" value={createForm.email} onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))} placeholder="name@example.com" /></div>
                    <div className="space-y-1.5"><Label>Role</Label>
                      {isSuperAdmin ? (
                        <select className={selectClass()} value={createForm.role} onChange={(e) => setCreateForm((f) => ({ ...f, role: e.target.value as Role }))}>
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                          <option value="admin">Admin</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                      ) : (
                        <p className="rounded-md border border-[#e3e7e4] bg-[#fafbfa] px-3 py-2 text-[13.5px] text-[#5d6b64]">Student. Only a super admin can create teachers and admins.</p>
                      )}
                    </div>
                    <div className="flex items-start gap-2.5 rounded-lg bg-[#f5f6f4] p-3 text-[13px] leading-relaxed text-[#5d6b64]">
                      <MailPlus className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6A2B]" />
                      {effectiveRole === "student"
                        ? "They will be emailed their login email and a generated password."
                        : "They will be emailed an invitation with a button to create their own password."}
                    </div>
                    {createError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{createError}</p>}
                    <Button onClick={createUser} disabled={createDisabled} className="h-11 w-full bg-[#FF6A2B] text-white hover:bg-[#f05d1d]">{creating ? "Creating..." : "Create and send email"}</Button>
                  </div>
                </>
              )}
            </DialogContent>
          </Dialog>
        }
      />

      {notice && (
        <div className={`mb-5 flex items-start justify-between gap-3 rounded-xl border p-4 text-[13.5px] ${notice.kind === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
          <div className="min-w-0 space-y-2">
            <p>{notice.text}</p>
            {notice.secret && (
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 break-all rounded bg-white/70 px-2 py-1.5 text-[12px]">{notice.secret}</code>
                <button onClick={() => navigator.clipboard?.writeText(notice.secret!)} className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white px-2.5 py-1.5 text-[12px] font-semibold shadow-sm"><Copy className="h-3.5 w-3.5" /> Copy</button>
              </div>
            )}
          </div>
          <button onClick={() => setNotice(null)} aria-label="Dismiss" className="shrink-0 rounded p-1 opacity-60 hover:opacity-100"><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-3 rounded-xl border border-[#e3e7e4] bg-white p-4">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.tone}`}><s.icon className="h-5 w-5" /></span>
            <span><span className="block text-[22px] font-bold leading-none text-[#0f1f18]">{s.value}</span><span className="mt-1 block text-[12.5px] text-[#5d6b64]">{s.label}</span></span>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a968f]" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email"
            className="h-10 w-full rounded-lg border border-[#d5dbd7] bg-white pl-10 pr-3 text-[14px] outline-none transition placeholder:text-[#a3ada7] focus:border-[#FF6A2B] focus:ring-4 focus:ring-[#FF6A2B]/10" />
        </div>
        <div className="flex gap-1 rounded-lg bg-[#eef1ee] p-1">
          {chips.map((c) => (
            <button key={c.key} onClick={() => setRoleFilter(c.key)}
              className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition ${roleFilter === c.key ? "bg-white text-[#0f1f18] shadow-sm" : "text-[#5d6b64] hover:text-[#0f1f18]"}`}>
              {c.label} <span className="ml-1 text-[#8a968f]">{counts[c.key]}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="No users found" text="Try a different search or filter." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#e3e7e4] bg-white">
          <div className="hidden grid-cols-[1fr_140px_130px_48px] gap-4 border-b border-[#eef1ee] bg-[#fafbfa] px-5 py-3 text-[11.5px] font-semibold uppercase tracking-wide text-[#8a968f] md:grid">
            <span>User</span><span>Role</span><span>Joined</span><span />
          </div>
          {filtered.map((u, i) => (
            <div key={u.id} className={`grid grid-cols-[1fr_auto] items-center gap-4 px-5 py-3.5 md:grid-cols-[1fr_140px_130px_48px] ${i > 0 ? "border-t border-[#eef1ee]" : ""}`}>
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0c3b2e] text-[12.5px] font-semibold text-white">{initials(u.firstName, u.lastName)}</span>
                <div className="min-w-0">
                  <p className="truncate text-[14.5px] font-semibold text-[#0f1f18]">{u.firstName} {u.lastName}{u.id === user?.id && <span className="ml-2 rounded bg-[#eef1ee] px-1.5 py-0.5 text-[10.5px] font-medium text-[#5d6b64]">You</span>}</p>
                  <p className="truncate text-[12.5px] text-[#5d6b64]">{u.email}</p>
                </div>
              </div>
              <span className={`hidden w-fit rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ring-1 ring-inset md:inline-flex ${rolePill[u.role]}`}>{roleLabels[u.role]}</span>
              <span className="hidden text-[13px] text-[#5d6b64] md:block">{u.createdAt ? fmtDay(u.createdAt) : "—"}</span>
              <div className="flex items-center justify-end gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ring-1 ring-inset md:hidden ${rolePill[u.role]}`}>{roleLabels[u.role]}</span>
                {(isSuperAdmin && u.id !== user?.id) || (isAdmin && u.role === "student") ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-[#5d6b64]" aria-label="User actions"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      <DropdownMenuItem className="cursor-pointer" onClick={() => sendPasswordLink(u)}><KeyRound className="mr-2 h-4 w-4" /> Send password link</DropdownMenuItem>
                      {isSuperAdmin && u.id !== user?.id && (
                        <>
                          <DropdownMenuItem className="cursor-pointer" onClick={() => setEditingRole({ id: u.id, name: `${u.firstName} ${u.lastName}`, role: u.role })}><Shield className="mr-2 h-4 w-4" /> Change role</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="cursor-pointer text-red-600 focus:text-red-600" onClick={() => deleteUser(u)}><Trash2 className="mr-2 h-4 w-4" /> Delete user</DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : <span className="h-8 w-8" />}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!editingRole} onOpenChange={(o) => { if (!o) setEditingRole(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle className="text-[18px]">Change role{editingRole ? ` for ${editingRole.name}` : ""}</DialogTitle></DialogHeader>
          {editingRole && (
            <div className="mt-2 space-y-4">
              <select className={selectClass()} value={editingRole.role} onChange={(e) => setEditingRole((r) => r && { ...r, role: e.target.value as Role })}>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <Button onClick={updateRole} className="h-11 w-full bg-[#FF6A2B] text-white hover:bg-[#f05d1d]">Update role</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
