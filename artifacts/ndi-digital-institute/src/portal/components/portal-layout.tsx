import { useState, useEffect, type ReactNode } from "react";
import { Link, useLocation, Redirect } from "wouter";
import { useAuth, apiFetch } from "../auth-context";
import {
  LayoutDashboard, BookOpen, ClipboardList, Video, MessageSquare,
  Users, LogOut, Menu, Bell, ChevronDown, ExternalLink, PanelLeftClose, PanelLeftOpen, KeyRound,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ndiLogoWhite from "@assets/ndi-logo-white.png";

type Role = "student" | "teacher" | "admin" | "super_admin";

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  roles: Role[];
  group: "Learn" | "Manage";
}

const allRoles: Role[] = ["student", "teacher", "admin", "super_admin"];

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/portal", icon: LayoutDashboard, roles: allRoles, group: "Learn" },
  { label: "Courses", href: "/portal/courses", icon: BookOpen, roles: allRoles, group: "Learn" },
  { label: "Assignments", href: "/portal/assignments", icon: ClipboardList, roles: allRoles, group: "Learn" },
  { label: "Classes", href: "/portal/classes", icon: Video, roles: allRoles, group: "Learn" },
  { label: "Forums", href: "/portal/forums", icon: MessageSquare, roles: allRoles, group: "Learn" },
  { label: "Users", href: "/portal/users", icon: Users, roles: ["admin", "super_admin"], group: "Manage" },
];

function isActive(item: NavItem, path: string) {
  return item.href === "/portal" ? path === "/portal" : path.startsWith(item.href);
}

function roleLabel(role: string) {
  return role === "super_admin" ? "Super Admin" : role.charAt(0).toUpperCase() + role.slice(1);
}

function initials(first: string, last: string) {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase();
}

function SidebarContent({ role, currentPath, user, onNavigate, onLogout, collapsed = false }: {
  role: string; currentPath: string; onNavigate?: () => void; onLogout: () => void; collapsed?: boolean;
  user: { firstName: string; lastName: string; email: string; role: string; avatar?: string | null };
}) {
  const items = navItems.filter((i) => i.roles.includes(role as Role));
  const groups = (["Learn", "Manage"] as const).map((g) => ({ name: g, items: items.filter((i) => i.group === g) })).filter((g) => g.items.length);

  return (
    <div className="flex h-full flex-col overflow-hidden text-white">
      <div className={`pb-6 pt-7 ${collapsed ? "px-0" : "px-6"}`}>
        <Link href="/portal" onClick={onNavigate} className={`block ${collapsed ? "mx-auto w-9" : ""}`}>
          {collapsed
            ? <img src={ndiLogoWhite} alt="NDI" className="h-7 w-9 object-cover object-left" />
            : <img src={ndiLogoWhite} alt="Niger Delta Innovate" className="h-7 w-auto" />}
        </Link>
        {!collapsed && <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Learning portal</p>}
      </div>

      <nav className={`flex-1 space-y-5 overflow-y-auto overflow-x-hidden pb-4 ${collapsed ? "px-2" : "px-3"}`}>
        {groups.map((g) => (
          <div key={g.name}>
            {collapsed
              ? <div className="mx-3 mb-2 h-px bg-white/10" />
              : <p className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/35">{g.name}</p>}
            <div className="space-y-0.5">
              {g.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item, currentPath);
                return (
                  <Link key={item.href} href={item.href} onClick={onNavigate}>
                    <span title={collapsed ? item.label : undefined} className={`group relative flex items-center rounded-lg py-2.5 text-[14px] font-medium transition-colors ${collapsed ? "justify-center px-0" : "gap-3 px-3"} ${
                      active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
                    }`}>
                      {active && <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#FF6A2B]" />}
                      <Icon size={18} className={`shrink-0 ${active ? "text-[#FF6A2B]" : "text-white/50 group-hover:text-white/80"}`} />
                      {!collapsed && item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className={`mb-3 ${collapsed ? "mx-2" : "mx-3"}`}>
        <a href="/" title={collapsed ? "Back to website" : undefined}
          className={`flex items-center rounded-lg py-2 text-[13px] text-white/50 transition-colors hover:bg-white/5 hover:text-white ${collapsed ? "justify-center" : "gap-3 px-3"}`}>
          <ExternalLink size={16} className="shrink-0" /> {!collapsed && "Back to website"}
        </a>
      </div>

      <div className={`border-t border-white/10 ${collapsed ? "flex flex-col items-center gap-3 px-2 py-4" : "p-4"}`}>
        <div className={`flex items-center ${collapsed ? "" : "gap-3"}`}>
          <Avatar className="h-9 w-9 shrink-0" title={collapsed ? `${user.firstName} ${user.lastName}` : undefined}>
            {user.avatar && <AvatarImage src={user.avatar} />}
            <AvatarFallback className="bg-[#FF6A2B] text-[13px] font-semibold text-white">{initials(user.firstName, user.lastName)}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-white">{user.firstName} {user.lastName}</p>
              <p className="truncate text-[11.5px] text-white/45">{roleLabel(user.role)}</p>
            </div>
          )}
          {!collapsed && (
            <button onClick={onLogout} title="Log out" className="rounded-md p-2 text-white/45 transition-colors hover:bg-white/10 hover:text-white"><LogOut size={16} /></button>
          )}
        </div>
        {collapsed && <button onClick={onLogout} title="Log out" className="rounded-md p-2 text-white/45 transition-colors hover:bg-white/10 hover:text-white"><LogOut size={16} /></button>}
      </div>
    </div>
  );
}

function ChangePasswordDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { user, token } = useAuth();
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  function close(o: boolean) {
    onOpenChange(o);
    if (!o) { setForm({ current: "", next: "", confirm: "" }); setError(""); setDone(false); }
  }

  async function submit() {
    setError("");
    if (form.next.length < 8) { setError("Your new password must be at least 8 characters."); return; }
    if (form.next !== form.confirm) { setError("The new passwords do not match."); return; }
    setSaving(true);
    try {
      await apiFetch(`/users/${user!.id}/password`, { method: "PUT", token: token!, body: JSON.stringify({ currentPassword: form.current, newPassword: form.next }) });
      setDone(true);
    } catch (err: any) { setError(err.message || "Could not change your password."); }
    setSaving(false);
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader><DialogTitle className="text-[18px]">{done ? "Password changed" : "Change your password"}</DialogTitle></DialogHeader>
        {done ? (
          <div className="space-y-4">
            <p className="text-[14px] text-[#34423b]">Your password has been updated. Use it the next time you sign in.</p>
            <Button onClick={() => close(false)} className="h-11 w-full bg-[#0c3b2e] text-white hover:bg-[#0a3026]">Done</Button>
          </div>
        ) : (
          <div className="mt-2 space-y-4">
            <div className="space-y-1.5"><Label>Current password</Label><Input type="password" autoComplete="current-password" value={form.current} onChange={(e) => setForm((f) => ({ ...f, current: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>New password</Label><Input type="password" autoComplete="new-password" value={form.next} onChange={(e) => setForm((f) => ({ ...f, next: e.target.value }))} placeholder="At least 8 characters" /></div>
            <div className="space-y-1.5"><Label>Confirm new password</Label><Input type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))} /></div>
            {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
            <Button onClick={submit} disabled={saving || !form.current || !form.next} className="h-11 w-full bg-[#FF6A2B] text-white hover:bg-[#f05d1d]">{saving ? "Saving..." : "Change password"}</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function PortalLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("ndi_sidebar_collapsed") === "1"; } catch { return false; }
  });

  const toggleCollapsed = () => setCollapsed((c) => {
    try { localStorage.setItem("ndi_sidebar_collapsed", c ? "0" : "1"); } catch {}
    return !c;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") { e.preventDefault(); toggleCollapsed(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!user) return null;

  const current = navItems.find((n) => isActive(n, location));

  return (
    <div className="flex h-screen bg-[#f5f6f4]">
      <aside className={`hidden flex-shrink-0 bg-gradient-to-b from-[#0c3b2e] to-[#07140F] transition-[width] duration-200 ease-out lg:block ${collapsed ? "w-[76px]" : "w-[264px]"}`}>
        <SidebarContent role={user.role} currentPath={location} user={user} onLogout={logout} collapsed={collapsed} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[264px] border-none bg-gradient-to-b from-[#0c3b2e] to-[#07140F] p-0 [&>button]:hidden">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent role={user.role} currentPath={location} user={user} onNavigate={() => setMobileOpen(false)} onLogout={logout} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 flex-shrink-0 items-center justify-between border-b border-[#e3e7e4] bg-white/80 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)}>
              <Menu size={20} />
            </Button>
            <Button variant="ghost" size="icon" className="hidden text-[#5d6b64] lg:inline-flex" onClick={toggleCollapsed}
              title={collapsed ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
              {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            </Button>
            <h2 className="text-[17px] font-semibold text-[#0f1f18]">{current?.label ?? "Portal"}</h2>
          </div>

          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="icon" className="text-[#5d6b64]"><Bell size={18} /></Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex h-10 items-center gap-2.5 px-2">
                  <Avatar className="h-8 w-8">
                    {user.avatar && <AvatarImage src={user.avatar} />}
                    <AvatarFallback className="bg-[#0c3b2e] text-[12px] font-semibold text-white">{initials(user.firstName, user.lastName)}</AvatarFallback>
                  </Avatar>
                  <div className="hidden text-left leading-tight sm:block">
                    <p className="text-[13px] font-semibold text-[#0f1f18]">{user.firstName} {user.lastName}</p>
                    <p className="text-[11px] text-[#5d6b64]">{roleLabel(user.role)}</p>
                  </div>
                  <ChevronDown size={14} className="text-[#5d6b64]" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-2">
                  <p className="text-sm font-semibold">{user.firstName} {user.lastName}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setPwOpen(true)} className="cursor-pointer">
                  <KeyRound size={14} className="mr-2" /> Change password
                </DropdownMenuItem>
                <DropdownMenuItem onClick={logout} className="cursor-pointer text-red-600 focus:text-red-600">
                  <LogOut size={14} className="mr-2" /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <ChangePasswordDialog open={pwOpen} onOpenChange={setPwOpen} />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1200px] p-4 sm:p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f5f6f4]">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#FF6A2B] border-t-transparent" />
      </div>
    );
  }

  if (!user) return <Redirect to="/portal/login" />;
  return <>{children}</>;
}
