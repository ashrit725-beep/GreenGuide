import { useEffect, useState } from "react";
import {
  Building2, Loader2, Globe2, Sprout, Leaf, Cloud, DollarSign, Users, MapPin, Truck,
  Snowflake, Factory, Store, Cpu, TrendingUp,
} from "lucide-react";
import {
  BarChart, Bar, ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell,
} from "recharts";
import api from "../lib/api";

const stageIcon = { sprout: Sprout, snowflake: Snowflake, factory: Factory, truck: Truck, store: Store };
const statusColor = (s) => (s.includes("delay") || s.includes("capacity") ? "text-accent" : "text-chart-1");

export default function FarmEnterprise() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/farm/enterprise").then((r) => setData(r.data));
  }, []);

  if (!data) return <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  const k = data.kpis;
  const kpis = [
    { icon: Building2, label: "Farms", value: k.farms.toLocaleString() },
    { icon: Globe2, label: "Acres", value: `${(k.total_acres / 1000).toFixed(0)}k` },
    { icon: Users, label: "Growers", value: k.growers.toLocaleString() },
    { icon: MapPin, label: "Regions", value: k.regions },
    { icon: Cloud, label: "Water saved", value: `${(k.water_saved_m_gal / 1000).toFixed(1)}B gal` },
    { icon: Leaf, label: "CO₂ credits", value: `${(k.co2_credits_tons / 1000).toFixed(0)}k t` },
    { icon: DollarSign, label: "Carbon rev.", value: `$${(k.carbon_revenue_usd / 1e6).toFixed(1)}M` },
    { icon: TrendingUp, label: "Yield uplift", value: `+${k.avg_yield_uplift_pct}%` },
  ];

  return (
    <div data-testid="farm-enterprise" className="space-y-6">
      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((x) => (
          <div key={x.label} className="bg-card rounded-2xl border border-border p-5 hover:-translate-y-1 transition-all duration-300">
            <x.icon className="h-5 w-5 text-primary mb-3" strokeWidth={1.5} />
            <div className="font-serif text-2xl font-semibold">{x.value}</div>
            <p className="text-xs text-muted-foreground mt-0.5">{x.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Regions chart */}
        <div className="bg-card rounded-2xl border border-border p-6">
          <h3 className="font-serif text-xl font-semibold mb-1">Regional performance</h3>
          <p className="text-sm text-muted-foreground mb-4">Acreage &amp; yield index across {data.regions.length} regions</p>
          <ResponsiveContainer width="100%" height={250}>
            <ComposedChart data={data.regions} margin={{ left: -10, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(42 14% 87%)" vertical={false} />
              <XAxis dataKey="name" stroke="hsl(100 7% 38%)" fontSize={11} tickLine={false} axisLine={false} interval={0} angle={-12} textAnchor="end" height={50} />
              <YAxis stroke="hsl(100 7% 38%)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(42 14% 87%)" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="acres" name="Acres" fill="hsl(103 23% 33%)" radius={[6, 6, 0, 0]} barSize={26} />
              <Line dataKey="yield_index" name="Yield index" stroke="hsl(30 42% 60%)" strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Carbon credits */}
        <div className="bg-card rounded-2xl border border-border p-6">
          <h3 className="font-serif text-xl font-semibold mb-1">Carbon credits &amp; revenue</h3>
          <p className="text-sm text-muted-foreground mb-4">Verified soil-carbon sequestration, last 6 months</p>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.carbon_trend} margin={{ left: -10, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(42 14% 87%)" vertical={false} />
              <XAxis dataKey="month" stroke="hsl(100 7% 38%)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="hsl(100 7% 38%)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(42 14% 87%)" }} />
              <Bar dataKey="credits" name="Credits (t)" radius={[6, 6, 0, 0]} barSize={26}>
                {data.carbon_trend.map((_, i) => <Cell key={i} fill="hsl(140 35% 38%)" />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Supply chain */}
      <div className="bg-card rounded-2xl border border-border p-6">
        <h3 className="font-serif text-xl font-semibold mb-1">Supply chain traceability</h3>
        <p className="text-sm text-muted-foreground mb-5">Field-to-shelf, tracked in real time</p>
        <div className="flex flex-col md:flex-row gap-3 md:items-stretch">
          {data.supply_chain.map((s, i) => {
            const Icon = stageIcon[s.icon] || Sprout;
            return (
              <div key={s.stage} className="flex-1 flex items-center gap-3 md:flex-col md:text-center bg-muted/40 rounded-xl p-4 relative">
                <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="font-medium text-sm">{s.stage}</p>
                  <p className={`text-xs font-medium ${statusColor(s.status)}`}>{s.status}</p>
                  <p className="text-xs text-muted-foreground">{s.throughput}</p>
                </div>
                {i < data.supply_chain.length - 1 && (
                  <div className="hidden md:block absolute -right-3 top-1/2 -translate-y-1/2 text-border z-10">→</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Fleet */}
      <div className="bg-card rounded-2xl border border-border p-6">
        <h3 className="font-serif text-xl font-semibold mb-1 flex items-center gap-2"><Cpu className="h-5 w-5 text-primary" strokeWidth={1.5} /> Autonomous fleet</h3>
        <p className="text-sm text-muted-foreground mb-5">Equipment utilization across the network</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.fleet.map((f) => (
            <div key={f.unit} className="bg-muted/40 rounded-xl p-4">
              <p className="font-medium text-sm">{f.unit}</p>
              <p className="text-xs text-muted-foreground mb-2">{f.active}/{f.total} active</p>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-chart-1 rounded-full transition-all duration-700" style={{ width: `${f.util}%` }} />
              </div>
              <p className="text-xs text-right mt-1 font-medium text-chart-1">{f.util}% util</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
