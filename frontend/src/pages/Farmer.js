import {
  Tractor, Droplets, Sprout, CloudRain, Satellite, Users, TrendingUp, WifiOff,
  CheckCircle2, ArrowUpRight,
} from "lucide-react";
import { PageHeader } from "../components/ui-bits";

const solutions = [
  {
    icon: Droplets, title: "Smart Water Management",
    features: ["Soil moisture sensing", "AI irrigation guidance", "Automated schedules", "Consumption analytics"],
    outcome: "Up to 40% less water used",
  },
  {
    icon: Sprout, title: "Soil Health & Regenerative Ag",
    features: ["Nutrient monitoring", "Organic fertilizer plans", "Compost tracking", "Crop rotation planning"],
    outcome: "Reduced chemical dependency",
  },
  {
    icon: CloudRain, title: "AI Weather Intelligence",
    features: ["Hyperlocal forecasting", "Frost & drought alerts", "Pest risk prediction", "Seasonal planning"],
    outcome: "Fewer crop losses",
  },
  {
    icon: Satellite, title: "Precision Agriculture",
    features: ["Drone & satellite imagery", "Crop health analytics", "AI disease detection", "Early problem ID"],
    outcome: "Higher yields, less pesticide",
  },
  {
    icon: TrendingUp, title: "Farm-to-Market Intelligence",
    features: ["Local demand forecasting", "Price trend analysis", "Buyer matching", "Harvest planning"],
    outcome: "Higher profitability, less waste",
  },
  {
    icon: Users, title: "Farmer Community Network",
    features: ["Knowledge sharing", "Equipment marketplace", "Training resources", "Local collaboration"],
    outcome: "Stronger communities",
  },
];

const impactTable = [
  { area: "Water Conservation", value: "30–40% Reduction" },
  { area: "Soil Health Improvement", value: "25–35% Increase" },
  { area: "Crop Yield Improvement", value: "15–25% Increase" },
  { area: "Labor Cost Reduction", value: "20–35% Reduction" },
  { area: "Food Waste Reduction", value: "25–40% Reduction" },
  { area: "Chemical Fertilizer Usage", value: "Up to 50% Reduction" },
  { area: "Farmer Profitability", value: "15–30% Increase" },
  { area: "Community Participation", value: "3x Increase" },
];

export default function Farmer() {
  return (
    <div>
      <PageHeader
        eyebrow="AGROPal for Farms"
        icon={Tractor}
        title="From backyard beds to working fields."
        subtitle="The same intelligence that cares for your houseplants scales to a connected agriculture ecosystem — precision farming, weather intelligence, market connectivity and community."
      />

      {/* Hero banner */}
      <div className="relative rounded-3xl overflow-hidden mb-10 h-64 sm:h-80">
        <img
          src="https://images.unsplash.com/photo-1673538064388-21d1aaaf6594?crop=entropy&cs=srgb&fm=jpg&q=85&w=2000"
          alt="Farmer in a field"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#2C332A]/85 to-transparent" />
        <div className="absolute inset-0 flex items-center px-8 sm:px-14">
          <div className="max-w-lg text-white">
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight">Grow more with less.</h2>
            <p className="mt-3 text-white/85">Less water, less waste, less cost — and a greater impact on local food ecosystems.</p>
          </div>
        </div>
      </div>

      {/* Solutions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        {solutions.map((s, i) => (
          <div
            key={s.title}
            data-testid={`farmer-solution-${i}`}
            style={{ animationDelay: `${i * 50}ms` }}
            className="bg-card rounded-2xl border border-border p-7 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 animate-float-up"
          >
            <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-5">
              <s.icon className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-3">{s.title}</h3>
            <ul className="space-y-2 mb-5">
              {s.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-chart-1 mt-0.5 shrink-0" strokeWidth={1.5} /> {f}
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-2 text-sm font-medium text-accent">
              <ArrowUpRight className="h-4 w-4" strokeWidth={2} /> {s.outcome}
            </div>
          </div>
        ))}
      </div>

      {/* Offline band */}
      <div className="bg-primary text-primary-foreground rounded-3xl p-8 sm:p-12 mb-12 grain relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-6">
          <div className="h-16 w-16 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
            <WifiOff className="h-8 w-8 text-accent" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="font-serif text-2xl sm:text-3xl font-semibold">Offline-first, always reliable.</h3>
            <p className="mt-2 text-primary-foreground/80 max-w-2xl">
              Edge computing and local AI keep recommendations flowing even when connectivity drops — then sync
              automatically when you're back online. Built for the realities of rural farming.
            </p>
          </div>
        </div>
      </div>

      {/* Impact table */}
      <div className="bg-card rounded-3xl border border-border overflow-hidden">
        <div className="p-8 border-b border-border">
          <span className="text-xs tracking-[0.2em] uppercase font-bold text-accent">Expected Impact</span>
          <h3 className="font-serif text-2xl sm:text-3xl font-semibold mt-2">Measurable outcomes for growers.</h3>
        </div>
        <div className="divide-y divide-border">
          {impactTable.map((r, i) => (
            <div key={r.area} data-testid={`farmer-impact-${i}`} className="flex items-center justify-between px-8 py-5 hover:bg-muted/40 transition-colors">
              <span className="font-medium">{r.area}</span>
              <span className="font-serif text-xl font-semibold text-primary">{r.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
