import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  Leaf, ScanLine, Stethoscope, BookOpen, FlaskConical, Sprout, MapPin, BarChart3,
  Droplets, Sun, Recycle, ArrowRight, Tractor, CloudRain, Users, TrendingUp, Sparkles, Quote, Microscope,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import DemoSlideshow from "../components/DemoSlideshow";

const features = [
  { icon: ScanLine, title: "AI Plant Scanner", desc: "Snap a photo and instantly identify your plant, its health, and what it needs next." },
  { icon: Microscope, title: "CropLab Intelligence", desc: "Detect GMO likelihood, variety, quality grade, freshness and contamination from one photo." },
  { icon: Stethoscope, title: "AI Plant Doctor", desc: "Diagnose issues with Dr. Sage — who reads your fix plan aloud in a natural voice." },
  { icon: BookOpen, title: "Plant Encyclopedia", desc: "Sunlight, water, soil, nutrients, companions and seasonal tags for every plant." },
  { icon: FlaskConical, title: "Nutrition Advisor", desc: "The right fertilizer, compost and organic fixes — and where to buy them nearby." },
  { icon: Sprout, title: "My Garden", desc: "Track every plant with growth stages, health scores, watering schedules and notes." },
  { icon: MapPin, title: "Local Store Finder", desc: "Discover nearby nurseries and garden centers for soil, compost and supplies." },
  { icon: BarChart3, title: "Impact Dashboard", desc: "See water saved, food grown, compost used and fertilizer reduced over time." },
  { icon: CloudRain, title: "Weather-Aware Watering", desc: "Smart watering tips that adapt to the forecast so you never waste a drop." },
];

const problems = [
  { icon: Droplets, title: "Water Scarcity", stat: "70%", desc: "of global freshwater goes to agriculture, much of it wasted on guesswork irrigation." },
  { icon: Recycle, title: "Soil Degradation", stat: "−", desc: "Excess chemical fertilizers deplete nutrients and damage long-term soil fertility." },
  { icon: CloudRain, title: "Climate Uncertainty", stat: "↑", desc: "Droughts, floods and heat extremes make proactive planning harder than ever." },
  { icon: TrendingUp, title: "Limited Market Visibility", stat: "−", desc: "Planting without demand insight leads to unsold produce and food waste." },
];

const impact = [
  { value: "30–40%", label: "Water Conservation" },
  { value: "25–35%", label: "Soil Health Increase" },
  { value: "15–25%", label: "Crop Yield Improvement" },
  { value: "20–35%", label: "Labor Cost Reduction" },
  { value: "25–40%", label: "Food Waste Reduction" },
  { value: "Up to 50%", label: "Less Chemical Fertilizer" },
  { value: "15–30%", label: "Farmer Profitability" },
  { value: "3x", label: "Community Participation" },
];

export default function Landing() {
  const { user } = useAuth();
  const ctaTo = user ? "/app/garden" : "/register";
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Nav */}
      <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? "glass border-b border-border/60" : ""}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-full bg-primary flex items-center justify-center shadow-md">
              <Leaf className="h-5 w-5 text-primary-foreground" strokeWidth={1.5} />
            </div>
            <span className={`font-serif text-2xl font-semibold tracking-tight transition-colors ${scrolled ? "text-foreground" : "text-white drop-shadow"}`}>GreenGuide</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/contact"
              data-testid="landing-contact-link"
              className={`hidden sm:block text-sm transition-colors px-3 py-2 ${scrolled ? "text-muted-foreground hover:text-foreground" : "text-white/90 hover:text-white"}`}
            >
              Contact
            </Link>
            <Link
              to="/login"
              data-testid="landing-login-link"
              className={`text-sm font-medium transition-colors px-3 py-2 ${scrolled ? "text-muted-foreground hover:text-foreground" : "text-white/90 hover:text-white"}`}
            >
              Sign in
            </Link>
            <Link
              to={ctaTo}
              data-testid="landing-cta-nav"
              className="bg-primary text-primary-foreground rounded-full px-5 py-2 text-sm font-medium shadow-md hover:bg-primary/90 transition-all duration-300"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative min-h-screen flex items-center">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1623005366105-b25ab78df21e?crop=entropy&cs=srgb&fm=jpg&q=85&w=2000"
            alt="Lush green garden"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#2C332A]/85 via-[#2C332A]/55 to-transparent" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 w-full pt-20">
          <div className="max-w-2xl animate-float-up">
            <div className="flex items-center gap-2 mb-5">
              <Sparkles className="h-4 w-4 text-accent" strokeWidth={1.5} />
              <span className="text-xs tracking-[0.2em] uppercase font-bold text-accent">AI Garden & Farm Copilot</span>
            </div>
            <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-semibold text-white leading-[1.05] tracking-tight">
              Everything your plant wishes it could tell you.
            </h1>
            <p className="mt-6 text-lg text-white/85 leading-relaxed max-w-xl">
              GreenGuide helps you identify plants, diagnose problems, feed soil the right way, and grow more
              while wasting less water, fewer resources, and less money.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to={ctaTo}
                data-testid="hero-get-started-btn"
                className="group bg-accent text-white rounded-full px-8 py-3.5 font-medium flex items-center gap-2 hover:bg-accent/90 transition-all duration-300"
              >
                Start growing smarter
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" strokeWidth={2} />
              </Link>
              <a href="#features" className="text-white/90 rounded-full px-6 py-3.5 border border-white/30 hover:bg-white/10 transition-all duration-300">
                Explore features
              </a>
            </div>
            <div className="mt-10 flex flex-wrap gap-6 text-white/80 text-sm">
              <span className="flex items-center gap-2"><Sun className="h-4 w-4 text-accent" strokeWidth={1.5} /> Smarter care</span>
              <span className="flex items-center gap-2"><Droplets className="h-4 w-4 text-accent" strokeWidth={1.5} /> Less water</span>
              <span className="flex items-center gap-2"><Recycle className="h-4 w-4 text-accent" strokeWidth={1.5} /> Less waste</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-14">
            <span className="text-xs tracking-[0.2em] uppercase font-bold text-accent">What's inside</span>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold mt-3 tracking-tight">One copilot for every step of growing.</h2>
            <p className="mt-4 text-muted-foreground text-lg">From the first seed to harvest, GreenGuide gives you AI-powered guidance grounded in sustainable practice.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((f, i) => (
              <div
                key={f.title}
                data-testid={`feature-card-${i}`}
                className="group bg-card rounded-2xl p-7 border border-border hover:-translate-y-1 hover:shadow-lg transition-all duration-300"
              >
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5 group-hover:bg-primary group-hover:text-primary-foreground text-primary transition-colors duration-300">
                  <f.icon className="h-6 w-6" strokeWidth={1.5} />
                </div>
                <h3 className="font-serif text-xl font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Demo slideshow */}
      <DemoSlideshow />

      {/* Mission band */}
      <section className="py-20 sm:py-28 bg-primary text-primary-foreground grain relative">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center relative z-10">
          <Tractor className="h-8 w-8 mx-auto mb-6 text-accent" strokeWidth={1.5} />
          <span className="text-xs tracking-[0.2em] uppercase font-bold text-accent">Our Mission</span>
          <h2 className="font-serif text-3xl sm:text-5xl font-semibold mt-4 leading-tight">
            Empowering growers through sustainable agriculture, AI, and community.
          </h2>
          <p className="mt-6 text-lg text-primary-foreground/80 leading-relaxed max-w-3xl mx-auto">
            By combining smart technology with regenerative practices, GreenGuide helps people conserve water,
            improve soil health, increase profitability, reduce environmental impact, and strengthen local
            food ecosystems — growing more with less.
          </p>
        </div>
      </section>

      {/* Problems */}
      <section className="py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-14">
            <span className="text-xs tracking-[0.2em] uppercase font-bold text-accent">The challenge</span>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold mt-3 tracking-tight">Growing more food with fewer resources.</h2>
            <p className="mt-4 text-muted-foreground text-lg">Agriculture faces unprecedented pressure. GreenGuide turns these challenges into actionable, sustainable decisions.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {problems.map((p) => (
              <div key={p.title} className="bg-card rounded-2xl p-7 border border-border">
                <p.icon className="h-7 w-7 text-accent mb-4" strokeWidth={1.5} />
                <div className="font-serif text-4xl font-semibold text-primary mb-1">{p.stat}</div>
                <h3 className="font-medium text-lg mb-2">{p.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Impact */}
      <section className="py-20 sm:py-28 bg-secondary/15 grain relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs tracking-[0.2em] uppercase font-bold text-accent">Expected impact</span>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold mt-3 tracking-tight">Real, measurable outcomes.</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {impact.map((m) => (
              <div key={m.label} className="bg-card rounded-2xl p-7 border border-border text-center hover:-translate-y-1 transition-all duration-300">
                <div className="font-serif text-3xl sm:text-4xl font-semibold text-primary">{m.value}</div>
                <p className="text-sm text-muted-foreground mt-2">{m.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quote / community */}
      <section className="py-20 sm:py-28">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="bg-card rounded-3xl border border-border p-10 sm:p-16 relative overflow-hidden">
            <Quote className="h-12 w-12 text-accent/30 mb-6" />
            <p className="font-serif text-2xl sm:text-4xl leading-snug text-foreground max-w-3xl">
              A connected ecosystem that uses AI, sustainable practices, and community to help growers do more
              with less — less water, less waste, less cost, and greater impact.
            </p>
            <div className="mt-8 flex items-center gap-3">
              <Users className="h-5 w-5 text-primary" strokeWidth={1.5} />
              <span className="text-muted-foreground">The GreenGuide value proposition</span>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 sm:py-28 bg-primary text-primary-foreground">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <Sprout className="h-10 w-10 mx-auto mb-6 text-accent animate-sway" strokeWidth={1.5} />
          <h2 className="font-serif text-3xl sm:text-5xl font-semibold leading-tight">Your greenest season starts today.</h2>
          <p className="mt-5 text-lg text-primary-foreground/80 max-w-xl mx-auto">
            Join GreenGuide and let AI help every plant — and every farm — thrive.
          </p>
          <Link
            to={ctaTo}
            data-testid="footer-cta-btn"
            className="inline-flex items-center gap-2 mt-9 bg-accent text-white rounded-full px-8 py-3.5 font-medium hover:bg-accent/90 transition-all duration-300"
          >
            Create your free account <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Link>
        </div>
      </section>

      <footer className="py-10 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-primary" strokeWidth={1.5} />
            <span className="font-serif text-xl font-semibold">GreenGuide</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/contact" data-testid="footer-contact-link" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Contact</Link>
            <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Sign in</Link>
          </div>
          <p className="text-sm text-muted-foreground">Grow more with less — water, waste, and cost. © 2026 GreenGuide.</p>
        </div>
      </footer>
    </div>
  );
}
