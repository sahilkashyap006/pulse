
import { useState } from "react";
import {
  Activity,
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password);
      }

      window.location.href = "/";
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.errors?.[0] ||
        err.message ||
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">

      {/* Left branding section */}
      <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#075A9C] via-[#1686D9] to-[#75CBF8] p-12 text-white lg:flex">

        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/20" />
        <div className="absolute -bottom-40 -left-32 h-[500px] w-[500px] rounded-full border border-white/20" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="rounded-xl bg-white/20 p-3 backdrop-blur">
            <Activity size={27} />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">
            Pulse
          </span>
        </div>

        <div className="relative z-10 max-w-lg">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm backdrop-blur">
            <Zap size={15} />
            Intelligent Uptime Monitoring
          </div>

          <h1 className="text-5xl font-bold leading-tight">
            Monitor smarter.
            <br />
            Stay online.
          </h1>

          <p className="mt-6 max-w-md text-lg leading-8 text-blue-50">
            Monitor your websites and APIs, detect downtime,
            track performance and keep your services reliable.
          </p>

          <div className="mt-10 grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur">
              <Activity size={22} />
              <p className="mt-3 font-semibold">Live Monitoring</p>
              <p className="mt-1 text-xs text-blue-100">
                Keep track of your services
              </p>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur">
              <ShieldCheck size={22} />
              <p className="mt-3 font-semibold">Incident Detection</p>
              <p className="mt-1 text-xs text-blue-100">
                Know when something goes wrong
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-sm text-blue-100">
          © 2026 Pulse Monitoring. Built for reliability.
        </p>
      </section>

      {/* Right authentication section */}
      <section className="flex flex-1 items-center justify-center px-6 py-12">

        <div className="w-full max-w-md">

          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="rounded-xl bg-brand-500 p-3 text-white">
              <Activity size={25} />
            </div>
            <span className="text-2xl font-extrabold">Pulse</span>
          </div>

          <div className="mb-8">
            <p className="mb-3 text-sm font-bold tracking-widest text-brand-600">
              WELCOME TO PULSE
            </p>

            <h2 className="text-3xl font-bold tracking-tight text-navy">
              {isLogin ? "Welcome back!" : "Create your account"}
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              {isLogin
                ? "Sign in to access your monitoring dashboard."
                : "Create an account and start monitoring your services."}
            </p>
          </div>

          {/* Login/Register switch */}
          <div className="mb-7 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setIsLogin(true);
                setError("");
              }}
              className={`rounded-lg py-3 text-sm font-semibold transition ${
                isLogin
                  ? "bg-white text-brand-600 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              Sign In
            </button>

            <button
              type="button"
              onClick={() => {
                setIsLogin(false);
                setError("");
              }}
              className={`rounded-lg py-3 text-sm font-semibold transition ${
                !isLogin
                  ? "bg-white text-brand-600 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              Sign Up
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Email address
              </label>

              <div className="flex items-center rounded-xl border border-slate-200 px-4 transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100">
                <Mail size={19} className="text-slate-400" />

                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-transparent px-3 py-4 text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Password
              </label>

              <div className="flex items-center rounded-xl border border-slate-200 px-4 transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100">
                <Lock size={19} className="text-slate-400" />

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent px-3 py-4 text-sm outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-brand-600"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-4 text-sm font-bold text-white shadow-lg shadow-brand-500/20 transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : isLogin
                  ? "Sign In"
                  : "Create Account"}

              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="mt-8 text-center text-xs leading-6 text-slate-400">
            Secure access to your Pulse monitoring workspace.
          </p>

        </div>
      </section>
    </div>
  );
}
