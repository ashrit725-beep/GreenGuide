import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, ScanLine, Droplets, Satellite, TrendingUp, CheckCircle2 } from "lucide-react";

const slides = [
  {
    icon: ScanLine,
    eyebrow: "Step 01 · See",
    title: "Scan a plant, get an instant diagnosis",
    desc: "Point your camera at any crop or plant. GreenGuide's vision AI identifies it, scores its health, and flags pests, disease or nutrient stress in seconds.",
    points: ["AI plant identification", "Health & issue detection", "Clear next-step actions"],
    image: "https://images.unsplash.com/photo-1536147210925-5cb7a7a4f9fe?crop=entropy&cs=srgb&fm=jpg&q=85&w=1400",
  },
  {
    icon: Droplets,
    eyebrow: "Step 02 · Manage",
    title: "Precision irrigation & soil intelligence",
    desc: "Field-level soil moisture, temperature and NDVI guide exactly when and how much to water — cutting waste while protecting yield, acre by acre.",
    points: ["Sensor-driven irrigation", "Soil health monitoring", "AI agronomy advisor"],
    image: "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?crop=entropy&cs=srgb&fm=jpg&q=85&w=1400",
  },
  {
    icon: Satellite,
    eyebrow: "Step 03 · Connect",
    title: "Works even with no internet",
    desc: "Lost cellular signal? Edge AI keeps running on-device, and GreenGuide syncs imagery, soil and market data over a satellite uplink — so decisions never stop.",
    points: ["Offline-first edge AI", "Satellite data sync", "Auto-resume when online"],
    image: "https://images.unsplash.com/photo-1614730321146-b6fa6a46bcb4?crop=entropy&cs=srgb&fm=jpg&q=85&w=1400",
  },
  {
    icon: TrendingUp,
    eyebrow: "Step 04 · Profit",
    title: "Market intelligence & measurable impact",
    desc: "Live crop prices, demand signals and buyer matching help you sell at the right time — while your dashboard tracks water saved, yield gained and waste reduced.",
    points: ["Price trends & buyer matching", "Yield forecasting", "Sustainability dashboard"],
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?crop=entropy&cs=srgb&fm=jpg&q=85&w=1400",
  },
];

export default function DemoSlideshow() {
  const [i, setI] = useState(0);
  const next = useCallback(() => setI((p) => (p + 1) % slides.length), []);
  const prev = () => setI((p) => (p - 1 + slides.length) % slides.length);

  useEffect(() => {
    const t = setInterval(next, 6000);
    return () => clearInterval(t);
  }, [next, i]);

  const s = slides[i];
  const Icon = s.icon;

  return (
    <section id="demo" className="py-20 sm:py-28 bg-secondary/10 grain relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="max-w-2xl mb-12">
          <span className="text-xs tracking-[0.2em] uppercase font-bold text-accent">See it in action</span>
          <h2 className="font-serif text-3xl sm:text-5xl font-semibold mt-3 tracking-tight">Four steps from seed to sold.</h2>
          <p className="mt-4 text-muted-foreground text-lg">A quick tour of how GreenGuide helps you grow smarter — for backyards and broad acres alike.</p>
        </div>

        <div className="bg-card rounded-3xl border border-border overflow-hidden grid lg:grid-cols-2" data-testid="demo-slideshow">
          <div className="relative h-64 lg:h-auto min-h-[20rem]">
            <img key={s.image} src={s.image} alt={s.title} className="absolute inset-0 w-full h-full object-cover animate-float-up" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#2C332A]/70 to-transparent lg:bg-gradient-to-r" />
            <span className="absolute top-5 left-5 text-xs tracking-[0.2em] uppercase font-bold text-white/90 bg-black/30 backdrop-blur rounded-full px-3 py-1">
              {s.eyebrow}
            </span>
          </div>

          <div className="p-8 sm:p-12 flex flex-col justify-center">
            <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-5">
              <Icon className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <h3 key={s.title} className="font-serif text-3xl font-semibold animate-float-up">{s.title}</h3>
            <p className="mt-4 text-muted-foreground leading-relaxed">{s.desc}</p>
            <ul className="mt-6 space-y-2.5">
              {s.points.map((p) => (
                <li key={p} className="flex items-center gap-2.5 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-chart-1 shrink-0" strokeWidth={1.5} /> {p}
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between mt-9">
              <div className="flex gap-2">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setI(idx)}
                    data-testid={`demo-dot-${idx}`}
                    className={`h-2 rounded-full transition-all duration-300 ${idx === i ? "w-8 bg-primary" : "w-2 bg-border hover:bg-secondary"}`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={prev} data-testid="demo-prev" className="h-10 w-10 rounded-full border border-border flex items-center justify-center hover:bg-muted transition-colors">
                  <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
                </button>
                <button onClick={next} data-testid="demo-next" className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-colors">
                  <ChevronRight className="h-5 w-5" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
