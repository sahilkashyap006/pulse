
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  Zap,
  ShieldCheck,
  ChartNoAxesCombined,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Auth() {
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isLogin = mode === "login";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password);
      }

      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setPassword("");
  };

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <div className="auth-showcase-decoration auth-circle-one" />
        <div className="auth-showcase-decoration auth-circle-two" />
        <div className="auth-showcase-decoration auth-grid" />

        <div className="auth-brand">
          <div className="auth-brand-icon">
            <Activity size={26} />
          </div>
          <span>Pulse</span>
        </div>

        <div className="auth-showcase-content">
          <div className="auth-kicker">
            <Zap size={15} />
            Intelligent Uptime Monitoring
          </div>

          <h1>
            Monitor smarter.
            <br />
            <span>Stay online.</span>
          </h1>

          <p className="auth-showcase-description">
            Monitor your websites and APIs, detect downtime, track performance
            and keep your services reliable.
          </p>

          <div className="auth-feature-grid">
            <div className="auth-feature">
              <Activity size={22} />
              <strong>Live Monitoring</strong>
              <span>Keep track of your services.</span>
            </div>

            <div className="auth-feature">
              <ShieldCheck size={22} />
              <strong>Incident Detection</strong>
              <span>Know when something goes wrong.</span>
            </div>

            <div className="auth-feature">
              <ChartNoAxesCombined size={22} />
              <strong>Performance Insights</strong>
              <span>Understand your uptime and speed.</span>
            </div>

            <div className="auth-feature">
              <Zap size={22} />
              <strong>Instant Alerts</strong>
              <span>Stay informed about downtime.</span>
            </div>
          </div>
        </div>

        <div className="auth-showcase-footer">
          <span>
            <span className="auth-footer-dot" />
            Monitoring made simple.
          </span>
          <span>Pulse Monitoring</span>
        </div>
      </section>

      <section className="auth-form-section">
        <div className="auth-form-container">
          <div className="auth-mobile-brand">
            <div className="auth-brand-icon">
              <Activity size={22} />
            </div>
            <span>Pulse</span>
          </div>

          <div className="auth-form-heading">
            <div className="auth-form-eyebrow">WELCOME TO PULSE</div>
            <h2>{isLogin ? "Welcome back!" : "Create your account"}</h2>
            <p>
              {isLogin
                ? "Sign in to access your monitoring dashboard."
                : "Get started and keep your services running smoothly."}
            </p>
          </div>

          <div className="auth-mode-switch">
            <button
              type="button"
              className={isLogin ? "selected" : ""}
              onClick={() => changeMode("login")}
            >
              Sign In
            </button>

            <button
              type="button"
              className={!isLogin ? "selected" : ""}
              onClick={() => changeMode("register")}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <label className="auth-label">
              Email address

              <div className="auth-input-wrapper">
                <Mail size={19} />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
            </label>

            <label className="auth-label">
              Password

              <div className="auth-input-wrapper">
                <LockKeyhole size={19} />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />

                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {!isLogin && (
              <div className="auth-password-hint">
                <CheckCircle2 size={15} />
                Use at least 6 characters.
              </div>
            )}

            <button
              type="submit"
              className="auth-submit-button"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : isLogin
                  ? "Sign in to Pulse"
                  : "Create account"}

              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="auth-form-divider">
            <span />
            <small>SECURE ACCESS</small>
            <span />
          </div>

          <div className="auth-security-note">
            <ShieldCheck size={18} />
            <span>Your monitoring workspace is protected.</span>
          </div>

          <p className="auth-switch-text">
            {isLogin ? "Don't have an account?" : "Already have an account?"}
            <button
              type="button"
              onClick={() => changeMode(isLogin ? "register" : "login")}
            >
              {isLogin ? "Create one" : "Sign in"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
