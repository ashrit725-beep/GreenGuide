import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Leaf, Loader2, MailCheck, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { formatApiError } from "../lib/api";

export default function VerifyEmail() {
  const { verifyEmail, resendCode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;

  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const inputs = useRef([]);

  useEffect(() => {
    if (!email) navigate("/register", { replace: true });
    else inputs.current[0]?.focus();
  }, [email, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const setDigit = (i, val) => {
    const v = val.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = v;
    setDigits(next);
    if (v && i < 5) inputs.current[i + 1]?.focus();
  };

  const onKeyDown = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) inputs.current[i - 1]?.focus();
  };

  const onPaste = (e) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (text) {
      const next = text.split("");
      while (next.length < 6) next.push("");
      setDigits(next);
      inputs.current[Math.min(text.length, 5)]?.focus();
    }
  };

  const submit = async (e) => {
    e?.preventDefault();
    const code = digits.join("");
    if (code.length !== 6) {
      setError("Enter all 6 digits.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await verifyEmail(email, code);
      toast.success("Email verified — welcome to GreenGuide! 🌱");
      navigate("/app/garden");
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      await resendCode(email);
      setCooldown(30);
      toast.success("A new code is on its way.");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Couldn't resend.");
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:block relative">
        <img
          src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?crop=entropy&cs=srgb&fm=jpg&q=85&w=1400"
          alt="Field"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#2C332A]/85 to-[#2C332A]/30" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <h2 className="font-serif text-4xl font-semibold leading-tight">Almost there.</h2>
          <p className="mt-3 text-white/80">Verify your email to unlock your garden and Farm OS.</p>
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

          <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-5">
            <MailCheck className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <h1 className="font-serif text-3xl font-semibold">Verify your email</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>.
          </p>

          <form onSubmit={submit} className="mt-8">
            <div className="flex gap-2 justify-between" onPaste={onPaste}>
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => (inputs.current[i] = el)}
                  data-testid={`verify-digit-${i}`}
                  inputMode="numeric"
                  value={d}
                  onChange={(e) => setDigit(i, e.target.value)}
                  onKeyDown={(e) => onKeyDown(i, e)}
                  className="w-12 h-14 text-center text-2xl font-semibold rounded-xl border border-border bg-card outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              ))}
            </div>
            {error && <p data-testid="verify-error" className="text-sm text-destructive mt-4">{error}</p>}
            <button
              type="submit"
              data-testid="verify-submit-btn"
              disabled={loading}
              className="mt-6 w-full bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />} Verify &amp; continue
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between text-sm">
            <Link to="/register" className="text-muted-foreground hover:text-foreground flex items-center gap-1">
              <ArrowLeft className="h-4 w-4" /> Change email
            </Link>
            <button
              onClick={resend}
              disabled={cooldown > 0}
              data-testid="verify-resend-btn"
              className="text-primary font-medium hover:underline disabled:opacity-50 disabled:no-underline"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
