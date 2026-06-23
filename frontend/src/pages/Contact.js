import { Link } from "react-router-dom";
import { useState } from "react";
import { Leaf, Phone, Mail, ArrowLeft, Send, MapPin, Sparkles, User } from "lucide-react";
import { toast } from "sonner";

const TEAM = [
  { name: "Ashrit Talluri", role: "Founder & Builder", phone: "7706493107", email: "aigreenguide@gmail.com" },
  { name: "Aadi Jaiswal", role: "Growth & Engagement Lead", phone: "(404) 922-7227" },
  { name: "Aditya Mirchandani", role: "Managing Director", phone: "(404) 855-1929" },
];
const FOUNDER = TEAM[0];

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
        </div>
      </section>

      {/* Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 grid lg:grid-cols-2 gap-10">
        {/* Team cards */}
        <div className="space-y-6" data-testid="team-cards">
          <div className="bg-card rounded-3xl border border-border p-8 sm:p-10">
            <h2 className="font-serif text-2xl font-semibold mb-1">Meet the team</h2>
            <p className="text-sm text-muted-foreground mb-7">The people building GreenGuide — reach any of us directly.</p>

            <div className="space-y-5">
              {TEAM.map((m, i) => (
                <div key={m.name} data-testid={`team-member-${i}`} className="rounded-2xl border border-border p-5 hover:border-primary/40 hover:bg-primary/5 transition-all duration-300">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <User className="h-6 w-6" strokeWidth={1.5} />
                    </div>
                    <div>
                      <h3 className="font-serif text-xl font-semibold leading-tight">{m.name}</h3>
                      <p className="text-sm text-accent font-medium">{m.role}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <a
                      href={`tel:${m.phone.replace(/[^0-9+]/g, "")}`}
                      data-testid={`team-phone-${i}`}
                      className="flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:border-primary hover:text-primary transition-colors"
                    >
                      <Phone className="h-4 w-4" strokeWidth={1.5} /> {m.phone}
                    </a>
                    {m.email && (
                      <a
                        href={`mailto:${m.email}`}
                        data-testid={`team-email-${i}`}
                        className="flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:border-primary hover:text-primary transition-colors break-all"
                      >
                        <Mail className="h-4 w-4 shrink-0" strokeWidth={1.5} /> {m.email}
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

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
