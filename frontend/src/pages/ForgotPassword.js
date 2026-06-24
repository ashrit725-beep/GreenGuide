import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Leaf, Loader2, ArrowLeft, MailCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatApiError } from "../lib/api";
import { toast } from "sonner";

export default function ForgotPassword() {
  const { forgotPassword, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState("request"); // request | reset
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const requestCode = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await forgotPassword(email);
      toast.success("If that email exists, a reset code is on its way.");
      setStep("reset");
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  const doReset = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email, code, password);
      toast.success("Password updated — you're signed in. 🌱");
      navigate("/app/garden");
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:block relative">
        <img
          src="https://images.unsplash.com/photo-1536147210925-5cb7a7a4f9fe?crop=entropy&cs=srgb&fm=jpg&q=85&w=1400"
          alt="Green plant leaves"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#2C332A]/80 to-[#2C332A]/20" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <h2 className="font-serif text-4xl font-semibold leading-tight">Let's get you back in.</h2>
          <p className="mt-3 text-white/80">Reset your password and keep growing smarter.</p>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12 bg-background">
        <div className="w-full max-w-sm">
          <Link to="/" className="flex items-center gap-2 mb-10">
            <div className="h-9 w-9 rounded-full bg-primary flex items-center justify-center">
              <Leaf className="h-5 w-5 text-primary-foreground" strokeWidth={1.5} />
            </div>
            <span className="font-serif text-2xl font-semibold">GreenGuide</span>
          </Link>

          {step === "request" ? (
            <>
              <h1 className="font-serif text-3xl font-semibold">Forgot password?</h1>
              <p className="text-muted-foreground mt-2 text-sm">Enter your email and we'll send you a reset code.</p>
              <form onSubmit={requestCode} className="mt-8 space-y-4">
                <div>
                  <label className="text-sm font-medium">Email</label>
                  <input
                    data-testid="forgot-email-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>
                {error && <p data-testid="forgot-error" className="text-sm text-destructive">{error}</p>}
                <button
                  data-testid="forgot-submit-btn"
                  disabled={loading}
                  className="w-full bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />} Send reset code
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-2 text-chart-1">
                <MailCheck className="h-5 w-5" strokeWidth={1.5} />
                <span className="text-sm font-medium">Code sent to {email}</span>
              </div>
              <h1 className="font-serif text-3xl font-semibold">Set a new password</h1>
              <p className="text-muted-foreground mt-2 text-sm">Enter the 6-digit code from your email and choose a new password.</p>
              <form onSubmit={doReset} className="mt-8 space-y-4">
                <div>
                  <label className="text-sm font-medium">Reset code</label>
                  <input
                    data-testid="reset-code-input"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    required
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 tracking-[0.4em] text-center text-lg outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">New password</label>
                  <input
                    data-testid="reset-password-input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="At least 8 characters"
                    className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>
                {error && <p data-testid="reset-error" className="text-sm text-destructive">{error}</p>}
                <button
                  data-testid="reset-submit-btn"
                  disabled={loading}
                  className="w-full bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />} Reset password
                </button>
                <button
                  type="button"
                  onClick={() => { setStep("request"); setError(""); }}
                  className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Use a different email
                </button>
              </form>
            </>
          )}

          <Link to="/login" data-testid="back-to-login-link" className="mt-6 flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} /> Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
