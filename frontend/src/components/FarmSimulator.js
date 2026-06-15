import { useEffect, useState, useRef } from "react";
import {
  Play, Loader2, Droplets, Sprout, DollarSign, Leaf, TrendingUp, Sparkles, Gauge, CloudRain, Repeat,
} from "lucide-react";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { toast } from "sonner";
import api from "../lib/api";

const CLIMATES = [
  { id: "arid", label: "Arid", icon: "🏜️" },
  { id: "temperate", label: "Temperate", icon: "🌤️" },
  { id: "tropical", label: "Tropical", icon: "🌴" },
];
const IRRIGATION = [
  { id: "ai_smart", label: "AI Smart" },
  { id: "high", label: "Flood (conventional)" },
  { id: "low", label: "Minimal" },
];
const FERTILIZER = [
  { id: "regenerative", label: "Regenerative" },
  { id: "balanced", label: "Balanced" },
  { id: "chemical", label: "Chemical" },
];

export default function FarmSimulator() {
  const [crops, setCrops] = useState([]);
  const [cfg, setCfg] = useState({ crop: "Corn", climate: "temperate", irrigation: "ai_smart", fertilizer: "regenerative", acres: 120 });
  const [running, setRunning] = useState(false);
  const [data, setData] = useState(null);
  const [visibleWeeks, setVisibleWeeks] = useState(0);
  const timer = useRef(null);

  useEffect(() => {
    api.get("/farm/sim-crops").then((r) => setCrops(r.data));
    return () => clearInterval(timer.current);
  }, []);

  const run = async () => {
    setRunning(true);
    setData(null);
    setVisibleWeeks(0);
    try {
      const res = await api.post("/farm/simulate", cfg);
      setData(res.data);
      // animate the season week by week
      clearInterval(timer.current);
      let w = 0;
      timer.current = setInterval(() => {
        w += 1;
        setVisibleWeeks(w);
        if (w >= res.data.result.weeks.length) clearInterval(timer.current);
      }, 130);
      toast.success("Season simulated 🌾");
    } catch {
      toast.error("Simulation failed.");
    } finally {
      setRunning(false);
    }
  };

  const r = data?.result;
  const c = data?.comparison;
  const chartData = r ? r.weeks.slice(0, visibleWeeks) : [];

  return (
    <div data-testid="farm-simulator" className="grid lg:grid-cols-3 gap-6">
      {/* Controls */}
      <div className="bg-card rounded-2xl border border-border p-6 h-fit lg:sticky lg:top-24">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="h-5 w-5 text-primary" strokeWidth={1.5} />
          <h3 className="font-serif text-xl font-semibold">Season Simulator</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-5">Model a 14-week growing season and see the impact of your choices.</p>

        <Label>Crop</Label>
        <div className="flex flex-wrap gap-2 mb-4">
          {crops.map((cr) => (
            <button
              key={cr.key}
              onClick={() => setCfg({ ...cfg, crop: cr.key })}
              data-testid={`sim-crop-${cr.key.toLowerCase()}`}
              className={`text-sm rounded-full px-3 py-1.5 border transition-all ${cfg.crop === cr.key ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"}`}
            >
              {cr.emoji} {cr.key}
            </button>
          ))}
        </div>

        <Label>Climate</Label>
        <div className="flex gap-2 mb-4">
          {CLIMATES.map((cl) => (
            <button
              key={cl.id}
              onClick={() => setCfg({ ...cfg, climate: cl.id })}
              data-testid={`sim-climate-${cl.id}`}
              className={`flex-1 text-sm rounded-xl px-2 py-2 border transition-all ${cfg.climate === cl.id ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"}`}
            >
              {cl.icon} {cl.label}
            </button>
          ))}
        </div>

        <Label>Irrigation strategy</Label>
        <div className="flex flex-col gap-2 mb-4">
          {IRRIGATION.map((o) => (
            <button
              key={o.id}
              onClick={() => setCfg({ ...cfg, irrigation: o.id })}
              data-testid={`sim-irrigation-${o.id}`}
              className={`text-sm rounded-xl px-3 py-2 border text-left transition-all ${cfg.irrigation === o.id ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"}`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <Label>Fertilizer / soil program</Label>
        <div className="flex flex-col gap-2 mb-4">
          {FERTILIZER.map((o) => (
            <button
              key={o.id}
              onClick={() => setCfg({ ...cfg, fertilizer: o.id })}
              data-testid={`sim-fertilizer-${o.id}`}
              className={`text-sm rounded-xl px-3 py-2 border text-left transition-all ${cfg.fertilizer === o.id ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"}`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <Label>Field size: {cfg.acres} acres</Label>
        <input
          type="range" min="10" max="2000" step="10" value={cfg.acres}
          onChange={(e) => setCfg({ ...cfg, acres: Number(e.target.value) })}
          data-testid="sim-acres"
          className="w-full accent-[#4A6741] mb-5"
        />

        <button
          onClick={run}
          disabled={running}
          data-testid="sim-run-btn"
          className="w-full bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" strokeWidth={1.5} />}
          {running ? "Simulating…" : "Run the season"}
        </button>
      </div>

      {/* Results */}
      <div className="lg:col-span-2 space-y-6">
        {!data && (
          <div className="bg-card rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
            <Sprout className="h-12 w-12 mx-auto mb-4 text-secondary animate-sway" strokeWidth={1.5} />
            <p className="font-serif text-2xl font-semibold text-foreground">Plan a season, see the future</p>
            <p className="mt-2">Pick your crop, climate and practices, then run a full simulated growing season.</p>
          </div>
        )}

        {data && (
          <>
            {/* Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4" data-testid="sim-result">
              <SummaryCard icon={Sprout} label="Yield" value={`${r.yield_tons.toLocaleString()}t`} sub={`${r.yield_per_acre}t/ac`} />
              <SummaryCard icon={Droplets} label="Water used" value={`${(r.water_used_gal / 1e6).toFixed(1)}M`} sub="gallons" />
              <SummaryCard icon={DollarSign} label="Profit" value={`$${(r.profit / 1000).toFixed(0)}k`} sub={`${data.emoji} ${data.crop}`} />
              <SummaryCard icon={Leaf} label="Sustainability" value={r.sustainability} sub="/ 100" highlight />
            </div>

            {/* Comparison vs conventional */}
            <div className="bg-primary text-primary-foreground rounded-2xl p-6 grain relative overflow-hidden">
              <div className="relative z-10">
                <p className="text-xs tracking-[0.2em] uppercase font-bold text-accent mb-3">vs. conventional flood + chemical</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <Delta label="Water saved" value={`${c.water_saved_pct}%`} good={c.water_saved_pct >= 0} icon={Droplets} />
                  <Delta label="Yield" value={`${c.yield_change_pct >= 0 ? "+" : ""}${c.yield_change_pct}%`} good={c.yield_change_pct >= 0} icon={Sprout} />
                  <Delta label="Profit" value={`${c.profit_change_pct >= 0 ? "+" : ""}${c.profit_change_pct}%`} good={c.profit_change_pct >= 0} icon={DollarSign} />
                  <Delta label="Sustainability" value={`+${c.sustainability_gain}`} good={c.sustainability_gain >= 0} icon={Leaf} />
                </div>
                <p className="text-sm text-primary-foreground/80 mt-4">
                  Saving {(c.water_saved_gal / 1e6).toFixed(1)}M gallons of water this season on {data.acres} acres.
                </p>
              </div>
            </div>

            {/* Season chart */}
            <div className="bg-card rounded-2xl border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-serif text-xl font-semibold">The season, week by week</h3>
                <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                  <Gauge className="h-4 w-4" strokeWidth={1.5} /> Week {visibleWeeks}/{r.weeks.length}
                </span>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <ComposedChart data={chartData} margin={{ left: -12, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(42 14% 87%)" vertical={false} />
                  <XAxis dataKey="week" stroke="hsl(100 7% 38%)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(100 7% 38%)" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(42 14% 87%)" }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="rainfall" name="Rain (mm)" fill="hsl(200 50% 70%)" radius={[3, 3, 0, 0]} barSize={10} />
                  <Bar dataKey="irrigation" name="Irrigation (mm)" fill="hsl(30 42% 60%)" radius={[3, 3, 0, 0]} barSize={10} />
                  <Line type="monotone" dataKey="moisture" name="Soil moisture %" stroke="hsl(103 23% 33%)" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="health" name="Crop health %" stroke="hsl(140 35% 38%)" strokeWidth={2.5} dot={false} strokeDasharray="5 3" />
                </ComposedChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5"><Leaf className="h-4 w-4 text-chart-1" strokeWidth={1.5} /> Final crop health {r.final_health}%</span>
                <span className="flex items-center gap-1.5"><Repeat className="h-4 w-4 text-accent" strokeWidth={1.5} /> Soil health {r.final_soil_health}% (regenerative builds it)</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Label({ children }) {
  return <p className="text-xs uppercase tracking-wider font-bold text-muted-foreground mb-2">{children}</p>;
}

function SummaryCard({ icon: Icon, label, value, sub, highlight }) {
  return (
    <div className={`rounded-2xl border p-5 ${highlight ? "bg-chart-1/10 border-chart-1/30" : "bg-card border-border"}`}>
      <Icon className={`h-5 w-5 mb-3 ${highlight ? "text-chart-1" : "text-primary"}`} strokeWidth={1.5} />
      <div className="font-serif text-2xl font-semibold">{value}</div>
      <p className="text-xs text-muted-foreground mt-0.5">{label} · {sub}</p>
    </div>
  );
}

function Delta({ label, value, good, icon: Icon }) {
  return (
    <div>
      <Icon className="h-4 w-4 text-accent mb-1.5" strokeWidth={1.5} />
      <div className={`font-serif text-2xl font-semibold ${good ? "text-white" : "text-accent"}`}>{value}</div>
      <p className="text-xs text-primary-foreground/70">{label}</p>
    </div>
  );
}
