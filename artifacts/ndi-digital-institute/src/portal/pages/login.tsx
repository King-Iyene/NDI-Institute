import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "../auth-context";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import ndiLogo from "@assets/ndi_logo_1788802126831.jpeg";

const LOGIN_IMAGE = "https://images.unsplash.com/photo-1531545514256-b1400bc00f31?w=1920&q=80";
const REGISTER_IMAGE = "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=1920&q=80";

function AuthShell({ children, image }: { children: React.ReactNode; image?: string }) {
  return (
    <div className="flex min-h-screen bg-white">
      {/* Form side */}
      <div className="flex flex-1 flex-col justify-center px-6 py-10 sm:px-12 lg:px-20 xl:px-28">
        <div className="mx-auto w-full max-w-[400px]">
          <Link href="/" className="inline-flex items-center gap-3 mb-12 group">
            <img src={ndiLogo} alt="NDI" className="h-8 rounded" />
            <span className="text-sm font-semibold text-gray-900">NDI Digital Institute</span>
          </Link>
          {children}
        </div>
      </div>

      {/* Image side */}
      <div className="hidden lg:block lg:w-[48%] relative overflow-hidden m-3 rounded-2xl">
        <img
          src={image || LOGIN_IMAGE}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-8">
          <p className="text-white/90 text-base font-medium leading-relaxed max-w-md">
            "Education is the passport to the future, for tomorrow belongs to those who prepare for it today."
          </p>
          <p className="text-white/50 text-sm mt-2">NDI Digital Institute, Port Harcourt</p>
        </div>
      </div>
    </div>
  );
}

function FormInput({ label, id, type = "text", value, onChange, placeholder, autoComplete, children }: {
  label: string; id: string; type?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; autoComplete?: string; children?: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-[13px] font-medium text-gray-600 mb-1.5">{label}</label>
      <div className="relative">
        <input
          id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder} autoComplete={autoComplete}
          className="w-full h-11 rounded-lg border border-gray-300 bg-white px-3.5 text-[14px] text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-[#FF6A2B] focus:ring-2 focus:ring-[#FF6A2B]/15"
        />
        {children}
      </div>
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="mb-5 rounded-lg bg-red-50 border border-red-100 px-4 py-3 text-[13px] text-red-600 flex items-start gap-2">
      <span className="shrink-0">&#9888;&#65039;</span>{message}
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
      <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
      <p className="mt-1 text-sm text-gray-500">Sign in to your account</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <ErrorBox message={error} />

        <FormInput label="Email" id="email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" />

        <FormInput label="Password" id="password" type={showPw ? "text" : "password"} value={password} onChange={setPassword} placeholder="Enter your password" autoComplete="current-password">
          <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" tabIndex={-1}>
            {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </FormInput>

        <button
          type="submit" disabled={loading}
          className="w-full h-11 rounded-lg text-[14px] font-semibold text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99]"
          style={{ background: "#FF6A2B" }}
        >
          {loading ? (
            <span className="flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Signing in...</span>
          ) : (
            <>Sign in <ArrowRight size={15} /></>
          )}
        </button>
      </form>

      <p className="mt-8 text-center text-[13px] text-gray-500">
        Don't have an account?{" "}
        <Link href="/portal/register" className="font-semibold text-[#FF6A2B] hover:underline">Create one</Link>
      </p>

      <p className="mt-4 text-center text-xs text-gray-400">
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
    <AuthShell image={REGISTER_IMAGE}>
      <h1 className="text-2xl font-bold text-gray-900">Create your account</h1>
      <p className="mt-1 text-sm text-gray-500">Start your learning journey today</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <ErrorBox message={error} />

        <div className="grid grid-cols-2 gap-3">
          <FormInput label="First name" id="firstName" value={firstName} onChange={setFirstName} placeholder="Amara" autoComplete="given-name" />
          <FormInput label="Last name" id="lastName" value={lastName} onChange={setLastName} placeholder="Okafor" autoComplete="family-name" />
        </div>

        <FormInput label="Email" id="regEmail" type="email" value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" />

        <FormInput label="Password" id="regPassword" type={showPw ? "text" : "password"} value={password} onChange={setPassword} placeholder="At least 6 characters" autoComplete="new-password">
          <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" tabIndex={-1}>
            {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </FormInput>

        <FormInput label="Confirm password" id="confirmPassword" type={showPw ? "text" : "password"} value={confirmPassword} onChange={setConfirmPassword} placeholder="Re-enter your password" autoComplete="new-password" />

        <button
          type="submit" disabled={loading}
          className="w-full h-11 rounded-lg text-[14px] font-semibold text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99]"
          style={{ background: "#FF6A2B" }}
        >
          {loading ? (
            <span className="flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Creating account...</span>
          ) : (
            <>Create account <ArrowRight size={15} /></>
          )}
        </button>
      </form>

      <p className="mt-8 text-center text-[13px] text-gray-500">
        Already have an account?{" "}
        <Link href="/portal/login" className="font-semibold text-[#FF6A2B] hover:underline">Sign in</Link>
      </p>

      <p className="mt-4 text-center text-xs text-gray-400">
        <Link href="/" className="hover:text-gray-600 transition-colors">&larr; Back to website</Link>
      </p>
    </AuthShell>
  );
}
