import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "../auth-context";
import { GraduationCap, Eye, EyeOff, ArrowRight } from "lucide-react";

const SIDE_IMAGE = "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1920&q=80";

function AuthShell({ children, image }: { children: React.ReactNode; image?: string }) {
  return (
    <div className="flex min-h-screen">
      <div className="flex flex-1 flex-col justify-center px-6 py-12 lg:px-16 xl:px-24">
        <div className="mx-auto w-full max-w-[420px]">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-10 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF6A2B] transition-transform group-hover:scale-105">
              <GraduationCap size={22} className="text-white" />
            </div>
            <div>
              <span className="text-lg font-bold text-gray-900 leading-tight block">NDI Portal</span>
              <span className="text-[11px] text-gray-400 leading-tight">Niger Delta Institute</span>
            </div>
          </Link>
          {children}
        </div>
      </div>
      <div className="hidden lg:block lg:w-[45%] xl:w-[50%] relative">
        <img
          src={image || SIDE_IMAGE}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, rgba(7,20,15,0.6) 0%, rgba(255,106,43,0.3) 100%)" }} />
        <div className="absolute bottom-0 left-0 right-0 p-10">
          <blockquote className="text-white/90 text-lg font-medium leading-relaxed">
            "The best investment you can make is in yourself and your skills."
          </blockquote>
          <p className="text-white/50 text-sm mt-3">NDI Digital Institute</p>
        </div>
      </div>
    </div>
  );
}

function InputField({ label, id, type = "text", value, onChange, placeholder, autoComplete, children }: {
  label: string; id: string; type?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; autoComplete?: string; children?: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
      <div className="relative">
        <input
          id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder} autoComplete={autoComplete}
          className="w-full h-12 rounded-xl border border-gray-200 bg-gray-50/50 px-4 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-[#FF6A2B] focus:ring-2 focus:ring-[#FF6A2B]/20 focus:bg-white"
        />
        {children}
      </div>
    </div>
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
    <AuthShell>
      <div>
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Welcome back</h1>
        <p className="mt-2 text-gray-500 text-[15px]">Sign in to continue learning</p>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="shrink-0 mt-0.5">&#9888;</span>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <InputField label="Email address" id="email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" />

        <InputField label="Password" id="password" type={showPw ? "text" : "password"} value={password} onChange={setPassword} placeholder="Enter your password" autoComplete="current-password">
          <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" tabIndex={-1}>
            {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </InputField>

        <button
          type="submit" disabled={loading}
          className="w-full h-12 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-[#FF6A2B]/25 active:scale-[0.98]"
          style={{ background: "linear-gradient(135deg, #FF6A2B 0%, #e85d20 100%)" }}
        >
          {loading ? (
            <span className="flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Signing in...</span>
          ) : (
            <>Sign in <ArrowRight size={16} /></>
          )}
        </button>
      </form>

      <div className="mt-8 flex items-center gap-4">
        <div className="h-px flex-1 bg-gray-200" />
        <span className="text-xs text-gray-400 uppercase tracking-wider">or</span>
        <div className="h-px flex-1 bg-gray-200" />
      </div>

      <p className="mt-6 text-center text-sm text-gray-500">
        Don't have an account?{" "}
        <Link href="/portal/register" className="font-semibold text-[#FF6A2B] hover:text-[#e85d20] transition-colors">Create one</Link>
      </p>

      <p className="mt-8 text-center text-xs text-gray-400">
        <Link href="/" className="hover:text-gray-600 transition-colors">&larr; Back to website</Link>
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
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      setError("All fields are required."); return;
    }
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
    <AuthShell image="https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1920&q=80">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Create your account</h1>
        <p className="mt-2 text-gray-500 text-[15px]">Start your learning journey today</p>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="shrink-0 mt-0.5">&#9888;</span>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <InputField label="First name" id="firstName" value={firstName} onChange={setFirstName} placeholder="Amara" autoComplete="given-name" />
          <InputField label="Last name" id="lastName" value={lastName} onChange={setLastName} placeholder="Okafor" autoComplete="family-name" />
        </div>

        <InputField label="Email address" id="regEmail" type="email" value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" />

        <InputField label="Password" id="regPassword" type={showPw ? "text" : "password"} value={password} onChange={setPassword} placeholder="At least 6 characters" autoComplete="new-password">
          <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" tabIndex={-1}>
            {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </InputField>

        <InputField label="Confirm password" id="confirmPassword" type={showPw ? "text" : "password"} value={confirmPassword} onChange={setConfirmPassword} placeholder="Re-enter your password" autoComplete="new-password" />

        <button
          type="submit" disabled={loading}
          className="w-full h-12 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-[#FF6A2B]/25 active:scale-[0.98]"
          style={{ background: "linear-gradient(135deg, #FF6A2B 0%, #e85d20 100%)" }}
        >
          {loading ? (
            <span className="flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Creating account...</span>
          ) : (
            <>Create account <ArrowRight size={16} /></>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-500">
        Already have an account?{" "}
        <Link href="/portal/login" className="font-semibold text-[#FF6A2B] hover:text-[#e85d20] transition-colors">Sign in</Link>
      </p>

      <p className="mt-8 text-center text-xs text-gray-400">
        <Link href="/" className="hover:text-gray-600 transition-colors">&larr; Back to website</Link>
      </p>
    </AuthShell>
  );
}
