import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Leaf, ChevronLeft, ChevronRight, X, Droplets, Sprout, CloudRain, TrendingUp, Satellite,
  ScanLine, Stethoscope, FlaskConical, MapPin, BarChart3, Server, Database, Cpu, Mail, Lock,
  Volume2, Rocket, Users, Building2, Home, CheckCircle2, ArrowRight, Quote, Play,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  RadialBarChart, RadialBar, PolarAngleAxis,
} from "recharts";

const GREEN = "hsl(103 23% 33%)";
const ACCENT = "hsl(30 42% 60%)";

const challengeData = [
  { name: "Water waste", value: 70 },
  { name: "Soil loss", value: 52 },
  { name: "Climate risk", value: 64 },
  { name: "Labor cost", value: 48 },
  { name: "Food waste", value: 40 },
];
const impactData = [
  { name: "Water saved", value: 40, fill: GREEN },
  { name: "Yield up", value: 25, fill: ACCENT },
  { name: "Less fertilizer", value: 50, fill: "hsl(140 35% 38%)" },
  { name: "Profit up", value: 30, fill: "hsl(36 55% 47%)" },
];

export default function Deck() {
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const slides = buildSlides(navigate);
  const total = slides.length;

  const next = useCallback(() => setI((p) => Math.min(total - 1, p + 1)), [total]);
  const prev = useCallback(() => setI((p) => Math.max(0, p - 1)), []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowRight" || e.key === " ") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "Escape") navigate("/");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, navigate]);

  return (
    <div className="fixed inset-0 bg-background overflow-hidden flex flex-col" data-testid="pitch-deck">
      {/* progress */}
      <div className="h-1 bg-border">
        <div className="h-full bg-primary transition-all duration-500" style={{ width: `${((i + 1) / total) * 100}%` }} />
      </div>

      {/* top bar */}
      <div className="flex items-center justify-between px-5 sm:px-8 py-3">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-full bg-primary flex items-center justify-center">
            <Leaf className="h-4 w-4 text-primary-foreground" strokeWidth={1.5} />
          </div>
          <span className="font-serif text-lg font-semibold">AGROPal</span>
          <span className="text-xs text-muted-foreground ml-2 hidden sm:inline">Pitch Deck</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground tabular-nums">{i + 1} / {total}</span>
          <button onClick={() => navigate("/")} data-testid="deck-exit" className="h-8 w-8 rounded-full border border-border flex items-center justify-center hover:bg-muted transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* slide */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-12 lg:px-24 py-6 flex items-center">
        <div key={i} className="w-full max-w-6xl mx-auto animate-float-up">{slides[i]}</div>
      </div>

      {/* controls */}
      <div className="flex items-center justify-between px-5 sm:px-8 py-4 border-t border-border">
        <button onClick={prev} disabled={i === 0} data-testid="deck-prev" className="flex items-center gap-1.5 text-sm rounded-full border border-border px-4 py-2 hover:bg-muted transition-colors disabled:opacity-40">
          <ChevronLeft className="h-4 w-4" /> Back
        </button>
        <div className="flex gap-1.5">
          {slides.map((_, idx) => (
            <button key={idx} onClick={() => setI(idx)} data-testid={`deck-dot-${idx}`} className={`h-2 rounded-full transition-all duration-300 ${idx === i ? "w-7 bg-primary" : "w-2 bg-border hover:bg-secondary"}`} />
          ))}
        </div>
        <button onClick={next} disabled={i === total - 1} data-testid="deck-next" className="flex items-center gap-1.5 text-sm rounded-full bg-primary text-primary-foreground px-4 py-2 hover:bg-primary/90 transition-colors disabled:opacity-40">
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function Eyebrow({ children }) {
  return <span className="text-xs tracking-[0.25em] uppercase font-bold text-accent">{children}</span>;
}

function buildSlides(navigate) {
  return [
    // 1 — Title
    <div className="text-center py-10">
      <div className="inline-flex h-20 w-20 rounded-3xl bg-primary items-center justify-center mb-8 animate-sway">
        <Leaf className="h-10 w-10 text-primary-foreground" strokeWidth={1.5} />
      </div>
      <Eyebrow>AI-Powered Sustainable Agriculture</Eyebrow>
      <h1 className="font-serif text-6xl sm:text-8xl font-semibold tracking-tight mt-4">AGROPal</h1>
      <p className="font-script text-3xl text-accent mt-3">Grow more with less.</p>
      <p className="text-lg text-muted-foreground mt-6 max-w-2xl mx-auto">
        An AI garden &amp; farm copilot that helps everyone — from home growers to enterprise farms —
        conserve water, heal soil, and grow healthier crops.
      </p>
      <div className="flex flex-wrap justify-center gap-4 mt-10 text-sm text-muted-foreground">
        <span className="flex items-center gap-2"><Droplets className="h-4 w-4 text-primary" strokeWidth={1.5} /> Less water</span>
        <span className="flex items-center gap-2"><Sprout className="h-4 w-4 text-primary" strokeWidth={1.5} /> Healthier crops</span>
        <span className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" strokeWidth={1.5} /> Greater profit</span>
      </div>
    </div>,

    // 2 — Problem
    <div>
      <Eyebrow>The Problem</Eyebrow>
      <h2 className="font-serif text-4xl sm:text-5xl font-semibold mt-3 mb-8">Growing more food with fewer resources.</h2>
      <div className="grid lg:grid-cols-2 gap-10 items-center">
        <div className="space-y-4">
          {[
            { icon: Droplets, t: "Agriculture uses ~70% of global freshwater", d: "much of it lost to guesswork irrigation." },
            { icon: Sprout, t: "Soil is degrading", d: "chemical overuse depletes nutrients and yields." },
            { icon: CloudRain, t: "Climate is unpredictable", d: "droughts & floods cause crop loss." },
            { icon: TrendingUp, t: "No market visibility", d: "supply/demand mismatch → food waste." },
          ].map((p) => (
            <div key={p.t} className="flex gap-3 bg-card border border-border rounded-2xl p-4">
              <p.icon className="h-6 w-6 text-accent shrink-0 mt-0.5" strokeWidth={1.5} />
              <div><p className="font-medium">{p.t}</p><p className="text-sm text-muted-foreground">{p.d}</p></div>
            </div>
          ))}
        </div>
        <div className="bg-card border border-border rounded-2xl p-6">
          <p className="text-sm text-muted-foreground mb-4">Severity of today's farming challenges</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={challengeData} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(42 14% 87%)" horizontal={false} />
              <XAxis type="number" hide domain={[0, 100]} />
              <YAxis type="category" dataKey="name" width={90} stroke="hsl(100 7% 38%)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(42 14% 87%)" }} />
              <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                {challengeData.map((_, idx) => <Cell key={idx} fill={idx % 2 ? ACCENT : GREEN} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>,

    // 3 — AGROPal solution
    <div>
      <Eyebrow>The Solution</Eyebrow>
      <h2 className="font-serif text-4xl sm:text-5xl font-semibold mt-3 mb-8">AGROPal: one connected ecosystem.</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: ScanLine, t: "AI Plant Scanner", d: "Identify & assess plant health from a photo." },
          { icon: Stethoscope, t: "AI Plant Doctor", d: "Diagnose issues + voice read-aloud fix plans." },
          { icon: Droplets, t: "Smart Irrigation", d: "Sensor + weather-driven watering decisions." },
          { icon: Satellite, t: "Satellite & Offline", d: "Edge AI that works with no internet." },
          { icon: FlaskConical, t: "Season Simulator", d: "Model a full season before you plant." },
          { icon: TrendingUp, t: "Market Intelligence", d: "Prices, demand & buyer matching." },
          { icon: MapPin, t: "Store Finder", d: "Local nurseries, soil & compost suppliers." },
          { icon: BarChart3, t: "Impact Dashboard", d: "Track water, yield & sustainability." },
        ].map((f) => (
          <div key={f.t} className="bg-card border border-border rounded-2xl p-5 hover:-translate-y-1 transition-all duration-300">
            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3">
              <f.icon className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <p className="font-medium">{f.t}</p>
            <p className="text-sm text-muted-foreground mt-1">{f.d}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        {[{ icon: Home, t: "Home gardeners" }, { icon: Users, t: "Family & co-op farms" }, { icon: Building2, t: "Enterprise agribusiness" }].map((s) => (
          <span key={s.t} className="flex items-center gap-2 bg-secondary/20 rounded-full px-4 py-2 text-sm"><s.icon className="h-4 w-4 text-primary" strokeWidth={1.5} /> {s.t}</span>
        ))}
      </div>
    </div>,

    // 4 — Tech Stack (architecture diagram)
    <div>
      <Eyebrow>Tech Stack</Eyebrow>
      <h2 className="font-serif text-4xl sm:text-5xl font-semibold mt-3 mb-8">Built modern, built to scale.</h2>
      <div className="grid lg:grid-cols-3 gap-5 items-stretch">
        <DiagramBox color="bg-primary text-primary-foreground" title="Frontend" items={[["React 19 + Router", Cpu], ["Tailwind + Recharts", BarChart3], ["Framer Motion", Play]]} />
        <div className="flex items-center justify-center">
          <ArrowRight className="hidden lg:block h-8 w-8 text-accent" strokeWidth={1.5} />
          <div className="lg:hidden h-8 w-8 rotate-90 text-accent"><ArrowRight className="h-8 w-8" strokeWidth={1.5} /></div>
        </div>
        <DiagramBox color="bg-card border border-border" title="Backend" items={[["FastAPI (Python)", Server], ["MongoDB + Motor", Database], ["JWT Auth + bcrypt", Lock]]} />
      </div>
      <div className="mt-6">
        <p className="text-sm text-muted-foreground mb-3 text-center">AI &amp; Integrations</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { icon: ScanLine, t: "Gemini 3.1 Pro", d: "Vision plant ID & diagnosis" },
            { icon: Volume2, t: "OpenAI TTS", d: "Doctor voice read-aloud" },
            { icon: Mail, t: "Gmail SMTP", d: "Email verification codes" },
            { icon: Satellite, t: "Edge AI Sim", d: "Offline-first satellite sync" },
          ].map((x) => (
            <div key={x.t} className="bg-card border border-border rounded-2xl p-4 text-center">
              <x.icon className="h-6 w-6 mx-auto text-accent mb-2" strokeWidth={1.5} />
              <p className="font-medium text-sm">{x.t}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{x.d}</p>
            </div>
          ))}
        </div>
      </div>
    </div>,

    // 5 — Live Demo
    <div>
      <Eyebrow>Live Demo</Eyebrow>
      <h2 className="font-serif text-4xl sm:text-5xl font-semibold mt-3 mb-8">See it working, right now.</h2>
      <div className="grid sm:grid-cols-2 gap-5">
        {[
          { icon: ScanLine, t: "Scan a plant", d: "Upload a photo → instant AI health report", to: "/app/scanner" },
          { icon: Stethoscope, t: "Talk to Dr. Sage", d: "Diagnose an issue and hear the fix aloud", to: "/app/doctor" },
          { icon: FlaskConical, t: "Run a season", d: "Simulate 14 weeks of growing in any climate", to: "/app/farmer" },
          { icon: Satellite, t: "Go offline", d: "Lose signal & sync over satellite", to: "/app/farmer" },
        ].map((d) => (
          <button key={d.t} onClick={() => navigate(d.to)} data-testid={`deck-demo-${d.to.split("/").pop()}`} className="text-left bg-card border border-border rounded-2xl p-6 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <d.icon className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <div className="flex-1">
              <p className="font-serif text-xl font-semibold">{d.t}</p>
              <p className="text-sm text-muted-foreground mt-1">{d.d}</p>
              <span className="inline-flex items-center gap-1 text-sm text-primary font-medium mt-3">Launch <ArrowRight className="h-4 w-4" /></span>
            </div>
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground mt-6 text-center">Demo login: <span className="font-medium text-foreground">demo@agropal.com / demo1234</span></p>
    </div>,

    // 6 — Future plans (roadmap)
    <div>
      <Eyebrow>Future Plans</Eyebrow>
      <h2 className="font-serif text-4xl sm:text-5xl font-semibold mt-3 mb-10">Where we grow next.</h2>
      <div className="relative pl-6">
        <div className="absolute left-2 top-2 bottom-2 w-px bg-border" />
        {[
          { q: "Now", t: "Core platform live", d: "Scanner, Doctor (voice), Farm OS, Simulator, satellite sim, email verification." },
          { q: "Next", t: "Real IoT & weather", d: "Live soil-moisture sensors, real weather/satellite APIs, geolocated store finder." },
          { q: "Q3", t: "Enterprise & teams", d: "Multi-farm orgs, role-based access, equipment-sharing marketplace." },
          { q: "Q4", t: "Community & marketplace", d: "Farmer network, buyer matching at scale, regional benchmarking." },
        ].map((r, idx) => (
          <div key={r.t} className="relative pb-8 last:pb-0">
            <div className={`absolute -left-[18px] top-1 h-4 w-4 rounded-full border-2 ${idx === 0 ? "bg-primary border-primary" : "bg-background border-secondary"}`} />
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-accent">{r.q}</span>
              <p className="font-serif text-xl font-semibold">{r.t}</p>
            </div>
            <p className="text-sm text-muted-foreground mt-1">{r.d}</p>
          </div>
        ))}
      </div>
    </div>,

    // 7 — Conclusion (impact)
    <div>
      <Eyebrow>Conclusion</Eyebrow>
      <h2 className="font-serif text-4xl sm:text-5xl font-semibold mt-3 mb-8">Measurable impact, at every scale.</h2>
      <div className="grid lg:grid-cols-2 gap-10 items-center">
        <div className="bg-card border border-border rounded-2xl p-6">
          <ResponsiveContainer width="100%" height={280}>
            <RadialBarChart innerRadius="25%" outerRadius="100%" data={impactData} startAngle={90} endAngle={-270}>
              <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
              <RadialBar background dataKey="value" cornerRadius={8} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(42 14% 87%)" }} />
            </RadialBarChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {impactData.map((d) => (
              <div key={d.name} className="flex items-center gap-2 text-sm">
                <span className="h-3 w-3 rounded-full" style={{ background: d.fill }} /> {d.name}: <b>{d.value}%</b>
              </div>
            ))}
          </div>
        </div>
        <div>
          <Quote className="h-10 w-10 text-accent/40 mb-4" />
          <p className="font-serif text-2xl sm:text-3xl leading-snug">
            AGROPal helps growers do more with less — less water, less waste, less cost, and greater impact.
          </p>
          <ul className="mt-6 space-y-2">
            {["Up to 40% less water", "15–25% higher yield", "Up to 50% less chemical fertilizer", "Works fully offline"].map((x) => (
              <li key={x} className="flex items-center gap-2 text-muted-foreground"><CheckCircle2 className="h-4 w-4 text-chart-1" strokeWidth={1.5} /> {x}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>,

    // 8 — Q&A
    <div className="text-center py-10">
      <div className="inline-flex h-16 w-16 rounded-2xl bg-primary items-center justify-center mb-6">
        <Sprout className="h-8 w-8 text-primary-foreground animate-sway" strokeWidth={1.5} />
      </div>
      <h2 className="font-serif text-5xl sm:text-7xl font-semibold tracking-tight">Thank you.</h2>
      <p className="font-script text-3xl text-accent mt-3">Questions?</p>
      <p className="text-muted-foreground mt-6 max-w-xl mx-auto">
        Let's grow a smarter, more sustainable future together. Try the live demo or reach out — we'd love your feedback.
      </p>
      <div className="flex flex-wrap justify-center gap-4 mt-9">
        <button onClick={() => navigate("/register")} className="bg-primary text-primary-foreground rounded-full px-8 py-3.5 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center gap-2">
          Try AGROPal <ArrowRight className="h-4 w-4" />
        </button>
        <button onClick={() => navigate("/")} className="rounded-full border border-border px-8 py-3.5 hover:bg-muted transition-colors">Back to site</button>
      </div>
    </div>,
  ];
}

function DiagramBox({ color, title, items }) {
  return (
    <div className={`rounded-2xl p-6 ${color}`}>
      <p className="font-serif text-2xl font-semibold mb-4">{title}</p>
      <div className="space-y-3">
        {items.map(([label, Icon]) => (
          <div key={label} className="flex items-center gap-3 text-sm">
            <Icon className="h-5 w-5 shrink-0 opacity-90" strokeWidth={1.5} /> {label}
          </div>
        ))}
      </div>
    </div>
  );
}
