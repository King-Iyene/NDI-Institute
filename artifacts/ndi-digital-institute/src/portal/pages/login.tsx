import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "../auth-context";
import { Eye, EyeOff, ArrowRight, Mail, Lock, User, AlertCircle, CheckCircle2 } from "lucide-react";
import ndiLogoDark from "@assets/ndi_logo_1788802126831.jpeg";
import ndiLogoWhite from "@assets/ndi-logo-white.png";

const LOGIN_IMAGE = "https://images.unsplash.com/photo-1624670319970-37aa780d4874?w=1600&q=80";
const REGISTER_IMAGE = "https://images.unsplash.com/photo-1581090700227-1e37b190418e?w=1600&q=80";

const highlights = [
  "Live classes with chat and automatic recordings",
  "Assignments and quizzes with clear deadlines",
  "Course forums to ask, answer and share files",
];

function AuthShell({ children, image, title, subtitle }: { children: ReactNode; image: string; title: string; subtitle: string }) {
  return (
    <div className="flex min-h-screen bg-white">
      <div className="flex w-full flex-col px-6 py-8 sm:px-12 lg:w-[46%] lg:px-16 xl:px-24">
        <Link href="/" className="inline-block self-start">
          <img src={ndiLogoDark} alt="Niger Delta Innovate" className="h-9 w-auto mix-blend-multiply" />
        </Link>

        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[#0f1f18]">{title}</h1>
          <p className="mt-2 text-[15px] text-[#5d6b64]">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>

        <p className="text-center text-xs text-[#8a968f]">
          <Link href="/" className="transition-colors hover:text-[#0f1f18]">&larr; Back to website</Link>
        </p>
      </div>

      <div className="relative hidden flex-1 overflow-hidden bg-[#0c3b2e] lg:block">
        <img src={image} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07140F] via-[#07140F]/55 to-[#0c3b2e]/30" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <img src={ndiLogoWhite} alt="" className="h-8 w-auto self-start opacity-95" />
          <div className="max-w-md">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FF6A2B]">Niger Delta Institute of Digital Technology</p>
            <h2 className="mt-3 text-[32px] font-bold leading-[1.15] tracking-tight text-white">Learn the skills that build careers in tech.</h2>
            <ul className="mt-6 space-y-3">
              {highlights.map((h) => (
                <li key={h} className="flex items-start gap-3 text-[14.5px] text-white/80">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#FF6A2B]" />
                  {h}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, id, type = "text", value, onChange, placeholder, autoComplete, icon: Icon, trailing }: {
  label: string; id: string; type?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; autoComplete?: string; icon: typeof Mail; trailing?: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-[#34423b]">{label}</label>
      <div className="relative">
        <Icon size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a968f]" />
        <input
          id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder} autoComplete={autoComplete}
          className="h-11 w-full rounded-lg border border-[#d5dbd7] bg-white pl-10 pr-10 text-[14px] text-[#0f1f18] outline-none transition placeholder:text-[#a3ada7] focus:border-[#FF6A2B] focus:ring-4 focus:ring-[#FF6A2B]/10"
        />
        {trailing}
      </div>
    </div>
  );
}

function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} tabIndex={-1} aria-label={shown ? "Hide password" : "Show password"}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a968f] transition-colors hover:text-[#0f1f18]">
      {shown ? <EyeOff size={17} /> : <Eye size={17} />}
    </button>
  );
}

function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-[13px] text-red-700">
      <AlertCircle size={16} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

function SubmitButton({ loading, idle, busy }: { loading: boolean; idle: string; busy: string }) {
  return (
    <button type="submit" disabled={loading}
      className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#FF6A2B] text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#f05d1d] hover:shadow-md active:scale-[0.99] disabled:opacity-60">
      {loading ? (<><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />{busy}</>) : (<>{idle}<ArrowRight size={16} /></>)}
    </button>
  );
}

export function LoginPage() {
  const [, navigate] = useLocation();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!email || !password) { setError("Please enter your email and password."); return; }
    setLoading(true);
    try {
      await login(email, password);
      navigate("/portal");
    } catch (err: any) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell image={LOGIN_IMAGE} title="Welcome back" subtitle="Sign in to continue to your learning portal.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBox message={error} />
        <Field label="Email address" id="email" type="email" icon={Mail} value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" />
        <Field label="Password" id="password" type={showPw ? "text" : "password"} icon={Lock} value={password} onChange={setPassword}
          placeholder="Enter your password" autoComplete="current-password" trailing={<PasswordToggle shown={showPw} onToggle={() => setShowPw(!showPw)} />} />
        <div className="pt-1"><SubmitButton loading={loading} idle="Sign in" busy="Signing in..." /></div>
      </form>

      <p className="mt-8 text-center text-[13.5px] text-[#5d6b64]">
        New to the portal?{" "}
        <Link href="/portal/register" className="font-semibold text-[#FF6A2B] hover:underline">Create an account</Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const [, navigate] = useLocation();
  const { register } = useAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!firstName || !lastName || !email || !password || !confirmPassword) { setError("All fields are required."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      await register({ email, password, firstName, lastName, role: "student" });
      navigate("/portal");
    } catch (err: any) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell image={REGISTER_IMAGE} title="Create your account" subtitle="Join the portal and start learning today.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBox message={error} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" id="firstName" icon={User} value={firstName} onChange={setFirstName} placeholder="Amara" autoComplete="given-name" />
          <Field label="Last name" id="lastName" icon={User} value={lastName} onChange={setLastName} placeholder="Okafor" autoComplete="family-name" />
        </div>
        <Field label="Email address" id="regEmail" type="email" icon={Mail} value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" />
        <Field label="Password" id="regPassword" type={showPw ? "text" : "password"} icon={Lock} value={password} onChange={setPassword}
          placeholder="At least 6 characters" autoComplete="new-password" trailing={<PasswordToggle shown={showPw} onToggle={() => setShowPw(!showPw)} />} />
        <Field label="Confirm password" id="confirmPassword" type={showPw ? "text" : "password"} icon={Lock} value={confirmPassword} onChange={setConfirmPassword}
          placeholder="Re-enter your password" autoComplete="new-password" />
        <div className="pt-1"><SubmitButton loading={loading} idle="Create account" busy="Creating account..." /></div>
      </form>

      <p className="mt-8 text-center text-[13.5px] text-[#5d6b64]">
        Already have an account?{" "}
        <Link href="/portal/login" className="font-semibold text-[#FF6A2B] hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}
