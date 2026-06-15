import { useEffect, useState } from "react";
import {
  BarChart3, Droplets, Apple, Recycle, FlaskConical, Leaf, Loader2, TrendingUp, Heart,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import api from "../lib/api";
import { PageHeader } from "../components/ui-bits";

const PIE_COLORS = ["hsl(103 23% 33%)", "hsl(30 42% 60%)", "hsl(36 55% 47%)", "hsl(75 14% 58%)"];

export default function Impact() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/impact").then((res) => setData(res.data));
  }, []);

  if (!data) {
    return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  const stats = [
    { icon: Droplets, label: "Water saved", value: `${data.water_saved_gal.toLocaleString()} gal`, color: "text-chart-1", bg: "bg-chart-1/10" },
    { icon: Apple, label: "Food grown", value: `${data.food_grown_lbs} lbs`, color: "text-accent", bg: "bg-accent/15" },
    { icon: Recycle, label: "Compost used", value: `${data.compost_used_lbs} lbs`, color: "text-chart-5", bg: "bg-chart-5/15" },
    { icon: FlaskConical, label: "Fertilizer reduced", value: `${data.fertilizer_reduced_pct}%`, color: "text-primary", bg: "bg-primary/10" },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Impact Dashboard"
        icon={BarChart3}
        title="Every plant makes a difference."
        subtitle="See the resources you've saved and the good you've grown — measured, month over month."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {stats.map((s, i) => (
          <div key={s.label} data-testid={`impact-stat-${i}`} className="bg-card rounded-2xl border border-border p-6 hover:-translate-y-1 transition-all duration-300">
            <div className={`h-11 w-11 rounded-xl ${s.bg} ${s.color} flex items-center justify-center mb-4`}>
              <s.icon className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <div className="font-serif text-3xl font-semibold">{s.value}</div>
            <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 mb-8">
        <MiniStat icon={Leaf} label="Plants tracked" value={data.plants_tracked} />
        <MiniStat icon={Heart} label="Avg health" value={`${data.avg_health}%`} />
        <MiniStat icon={Recycle} label="CO₂ offset" value={`${data.co2_offset_lbs} lbs`} />
        <MiniStat icon={TrendingUp} label="Less fertilizer" value={`${data.fertilizer_reduced_pct}%`} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card rounded-2xl border border-border p-6">
          <h3 className="font-serif text-xl font-semibold mb-1">Water: used vs. saved</h3>
          <p className="text-sm text-muted-foreground mb-5">Gallons over the last 6 months</p>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={data.monthly_water} margin={{ left: -10, right: 10 }}>
              <defs>
                <linearGradient id="saved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(103 23% 33%)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="hsl(103 23% 33%)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="used" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(30 42% 60%)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="hsl(30 42% 60%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(42 14% 87%)" vertical={false} />
              <XAxis dataKey="month" stroke="hsl(100 7% 38%)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="hsl(100 7% 38%)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(42 14% 87%)" }} />
              <Area type="monotone" dataKey="saved" stroke="hsl(103 23% 33%)" strokeWidth={2} fill="url(#saved)" name="Saved" />
              <Area type="monotone" dataKey="used" stroke="hsl(30 42% 60%)" strokeWidth={2} fill="url(#used)" name="Used" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-2xl border border-border p-6">
          <h3 className="font-serif text-xl font-semibold mb-1">Resource breakdown</h3>
          <p className="text-sm text-muted-foreground mb-3">Where your impact comes from</p>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={data.resource_breakdown} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                {data.resource_breakdown.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(42 14% 87%)" }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {data.resource_breakdown.map((r, i) => (
              <div key={r.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className="h-3 w-3 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} /> {r.name}
                </span>
                <span className="font-medium">{r.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ icon: Icon, label, value }) {
  return (
    <div className="bg-secondary/15 rounded-2xl p-5 text-center">
      <Icon className="h-5 w-5 mx-auto text-primary mb-2" strokeWidth={1.5} />
      <div className="font-serif text-2xl font-semibold">{value}</div>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}
