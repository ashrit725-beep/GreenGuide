import { Link } from "react-router-dom";
import { useState } from "react";
import { Leaf, Phone, Mail, ArrowLeft, Send, MapPin, Sparkles } from "lucide-react";
import { toast } from "sonner";

const TEAM = [
  { name: "Ashrit Talluri", role: "Founder & Builder", phone: "7706493107", email: "aigreenguide@gmail.com", grad: "from-primary to-secondary" },
  { name: "Aadi Jaiswal", role: "Growth & Engagement Lead", phone: "(404) 922-7227", grad: "from-accent to-amber-500" },
  { name: "Aditya Mirchandani", role: "Managing Director", phone: "(404) 855-1929", grad: "from-emerald-600 to-teal-500" },
];
const FOUNDER = TEAM[0];
const initials = (n) => n.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.message.trim()) {
      toast.error("Please add your name and a message.");
      return;
    }
    const subject = encodeURIComponent(`GreenGuide enquiry from ${form.name}`);
    const body = encodeURIComponent(`${form.message}\n\n— ${form.name}${form.email ? ` (${form.email})` : ""}`);
    window.location.href = `mailto:${FOUNDER.email}?subject=${subject}&body=${body}`;
    toast.success("Opening your email app to send the message…");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="glass border-b border-border/60 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" data-testid="contact-logo-link" className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-full bg-primary flex items-center justify-center">
              <Leaf className="h-5 w-5 text-primary-foreground" strokeWidth={1.5} />
            </div>
            <span className="font-serif text-2xl font-semibold tracking-tight">GreenGuide</span>
          </Link>
          <Link to="/" data-testid="contact-back-link" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} /> Back home
          </Link>
        </div>
      </header>

      {/* Hero band */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground grain">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 relative z-10">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-4 w-4 text-accent" strokeWidth={1.5} />
            <span className="text-xs tracking-[0.2em] uppercase font-bold text-accent">Get in touch</span>
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold leading-tight max-w-3xl">
            Let's grow something great together.
          </h1>
          <p className="mt-5 text-lg text-primary-foreground/85 max-w-2xl leading-relaxed">
            Questions, feedback, partnerships or a demo for your farm? Reach out directly — we read every message
            and usually reply within a day.
          </p>
          <div className="mt-8 flex flex-wrap gap-3" data-testid="hero-contact">
            <a
              href={`mailto:${FOUNDER.email}`}
              data-testid="hero-email-link"
              className="group inline-flex items-center gap-3 rounded-full bg-white/95 text-primary px-6 py-3.5 font-medium shadow-lg hover:bg-white transition-all duration-300"
            >
              <Mail className="h-5 w-5" strokeWidth={1.5} />
              <span className="text-base sm:text-lg break-all">{FOUNDER.email}</span>
            </a>
            <a
              href={`tel:${FOUNDER.phone.replace(/[^0-9+]/g, "")}`}
              data-testid="hero-phone-link"
              className="inline-flex items-center gap-3 rounded-full border border-white/40 px-6 py-3.5 font-medium hover:bg-white/10 transition-all duration-300"
            >
              <Phone className="h-5 w-5" strokeWidth={1.5} />
              <span className="text-base sm:text-lg">{FOUNDER.phone}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 grid lg:grid-cols-2 gap-10">
        {/* Team cards */}
        <div className="space-y-5" data-testid="team-cards">
          <div className="mb-1">
            <span className="text-xs tracking-[0.2em] uppercase font-bold text-accent">The team</span>
            <h2 className="font-serif text-3xl font-semibold mt-2">Meet the people behind GreenGuide.</h2>
            <p className="text-sm text-muted-foreground mt-2">Reach any of us directly — we'd love to hear from you.</p>
          </div>

          {TEAM.map((m, i) => (
            <div
              key={m.name}
              data-testid={`team-member-${i}`}
              className="group relative overflow-hidden bg-card rounded-3xl border border-border p-6 sm:p-7 hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              <div className={`absolute -top-16 -right-16 h-40 w-40 rounded-full bg-gradient-to-br ${m.grad} opacity-10 blur-xl group-hover:opacity-20 transition-opacity duration-500`} />
              <div className="relative flex items-start gap-4">
                <div className={`h-14 w-14 rounded-2xl bg-gradient-to-br ${m.grad} text-white flex items-center justify-center shrink-0 shadow-md font-serif text-lg font-semibold`}>
                  {initials(m.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-serif text-xl font-semibold leading-tight">{m.name}</h3>
                    {i === 0 && <span className="text-[10px] uppercase tracking-wider font-bold bg-primary/10 text-primary rounded-full px-2 py-0.5">Founder</span>}
                  </div>
                  <p className="text-sm text-accent font-medium mb-3.5">{m.role}</p>
                  <div className="flex flex-wrap gap-2.5">
                    <a
                      href={`tel:${m.phone.replace(/[^0-9+]/g, "")}`}
                      data-testid={`team-phone-${i}`}
                      className="inline-flex items-center gap-2 rounded-full bg-muted/60 px-4 py-2 text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors duration-300"
                    >
                      <Phone className="h-4 w-4" strokeWidth={1.5} /> {m.phone}
                    </a>
                    {m.email && (
                      <a
                        href={`mailto:${m.email}`}
                        data-testid={`team-email-${i}`}
                        className="inline-flex items-center gap-2 rounded-full bg-muted/60 px-4 py-2 text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors duration-300 break-all"
                      >
                        <Mail className="h-4 w-4 shrink-0" strokeWidth={1.5} /> {m.email}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div className="bg-secondary/15 rounded-3xl border border-border p-6 flex items-start gap-3">
            <MapPin className="h-5 w-5 text-primary mt-0.5 shrink-0" strokeWidth={1.5} />
            <p className="text-sm text-muted-foreground leading-relaxed">
              Building a more sustainable future for growers everywhere — one smart, water-saving decision at a time.
            </p>
          </div>
        </div>

        {/* Message form */}
        <div className="bg-card rounded-3xl border border-border p-8 sm:p-10">
          <h2 className="font-serif text-2xl font-semibold mb-1">Send a message</h2>
          <p className="text-sm text-muted-foreground mb-6">We'll get back to you at the email you provide.</p>
          <form onSubmit={submit} className="space-y-4" data-testid="contact-form">
            <div>
              <label className="text-xs uppercase tracking-wider font-bold text-muted-foreground">Your name</label>
              <input
                data-testid="contact-form-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Jane Grower"
                className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider font-bold text-muted-foreground">Your email</label>
              <input
                data-testid="contact-form-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider font-bold text-muted-foreground">Message</label>
              <textarea
                data-testid="contact-form-message"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                rows={5}
                placeholder="How can we help you grow?"
                className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              />
            </div>
            <button
              type="submit"
              data-testid="contact-form-submit"
              className="w-full bg-primary text-primary-foreground rounded-full py-3.5 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center justify-center gap-2"
            >
              <Send className="h-4 w-4" strokeWidth={1.5} /> Send message
            </button>
          </form>
        </div>
      </section>

      <footer className="py-10 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-primary" strokeWidth={1.5} />
            <span className="font-serif text-xl font-semibold">GreenGuide</span>
          </div>
          <p className="text-sm text-muted-foreground">© 2026 GreenGuide · Founded by {FOUNDER.name}</p>
        </div>
      </footer>
    </div>
  );
}
