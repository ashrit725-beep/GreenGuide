import { useEffect, useState, useRef, useCallback } from "react";
import {
  Tractor, Droplets, Sprout, Satellite, TrendingUp, TrendingDown, Loader2, Wifi, WifiOff,
  CheckCircle2, AlertTriangle, Activity, Leaf, Gauge, CloudRain, RadioTower, Send, Building2,
  Home, Users, ArrowUpRight, Sparkles, Signal, Globe2, Clock, Database, Plus, Trash2, X,
  Pencil, History, ListTodo, Sun, Cloud, Wind, Thermometer,
} from "lucide-react";
import {
  LineChart, Line, ComposedChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { toast } from "sonner";
import api from "../lib/api";
import { PageHeader } from "../components/ui-bits";
import FarmSimulator from "../components/FarmSimulator";
import FarmEnterprise from "../components/FarmEnterprise";
import FarmBriefing from "../components/FarmBriefing";
import FarmTasks from "../components/FarmTasks";

const TABS = [
  { id: "overview", label: "Fields", icon: Activity },
  { id: "tasks", label: "Tasks", icon: ListTodo },
  { id: "irrigation", label: "Smart Irrigation", icon: Droplets },
  { id: "simulator", label: "Season Simulator", icon: Sparkles },
  { id: "connectivity", label: "Satellite & Offline", icon: Satellite },
  { id: "market", label: "Market", icon: TrendingUp },
  { id: "enterprise", label: "Enterprise", icon: Building2 },
];

const statusStyle = {
  Optimal: "bg-chart-1/15 text-chart-1",
  "Needs Water": "bg-accent/20 text-accent",
  Alert: "bg-destructive/15 text-destructive",
};

const segments = [
  { icon: Home, title: "Home & Market Gardeners", desc: "Plant ID, doctor, reminders and store finder for thriving backyard plots." },
  { icon: Users, title: "Family & Co-op Farms", desc: "Field-level irrigation, soil health and market timing that pays for itself." },
  { icon: Building2, title: "Enterprise & Agribusiness", desc: "Multi-field satellite monitoring, yield forecasting and supply analytics at scale." },
];

const impactTable = [
  { area: "Water Conservation", value: "30–40%" },
  { area: "Soil Health Improvement", value: "25–35%" },
  { area: "Crop Yield Improvement", value: "15–25%" },
  { area: "Labor Cost Reduction", value: "20–35%" },
  { area: "Food Waste Reduction", value: "25–40%" },
  { area: "Chemical Fertilizer", value: "Up to 50% less" },
  { area: "Farmer Profitability", value: "15–30%" },
  { area: "Community Participation", value: "3x" },
];

export default function Farmer() {
  const [tab, setTab] = useState("overview");
  const [data, setData] = useState(null);
  const [market, setMarket] = useState([]);

  const loadOverview = useCallback(() => {
    return api.get("/farm/overview").then((r) => setData(r.data));
  }, []);

  useEffect(() => {
    loadOverview();
    api.get("/farm/market").then((r) => setMarket(r.data));
  }, [loadOverview]);

  return (
    <div>
      <PageHeader
        eyebrow="Farm OS · Command Center"
        icon={Tractor}
        title="One platform, from backyard beds to thousand-acre operations."
        subtitle="Precision irrigation, satellite crop monitoring, AI agronomy and live market intelligence — built to work even when the internet doesn't."
      />

      {/* Hero banner + KPIs */}
      <div className="relative rounded-3xl overflow-hidden mb-8 h-56 sm:h-72">
        <img
          src="https://images.unsplash.com/photo-1673538064388-21d1aaaf6594?crop=entropy&cs=srgb&fm=jpg&q=85&w=2000"
          alt="Farmer in a field"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#2C332A]/90 via-[#2C332A]/55 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center px-8 sm:px-12 text-white">
          <p className="font-script text-2xl text-accent">{data?.farm_name || "Green Valley Farms"}</p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight mt-1">Grow more with less.</h2>
          {data && (
            <div className="flex flex-wrap gap-6 mt-5">
              <Kpi label="Acres" value={data.kpis.total_acres} />
              <Kpi label="Crop Health" value={`${data.kpis.avg_health}%`} />
              <Kpi label="Yield Forecast" value={`${data.kpis.yield_forecast_tons}t`} />
              <Kpi label="Water Saved" value={`${data.kpis.water_saved_pct}%`} />
              <Kpi label="Alerts" value={data.kpis.active_alerts} highlight={data.kpis.active_alerts > 0} />
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            data-testid={`farm-tab-${t.id}`}
            className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm border transition-all duration-300 ${
              tab === t.id ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"
            }`}
          >
            <t.icon className="h-4 w-4" strokeWidth={1.5} /> {t.label}
          </button>
        ))}
      </div>

      {!data ? (
        <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <>
          {tab === "overview" && <Overview fields={data.fields} reload={loadOverview} />}
          {tab === "tasks" && <FarmTasks />}
          {tab === "irrigation" && <Irrigation fields={data.fields} reload={loadOverview} />}
          {tab === "simulator" && <FarmSimulator />}
          {tab === "connectivity" && <Connectivity />}
          {tab === "market" && <Market market={market} />}
          {tab === "enterprise" && <FarmEnterprise />}
        </>
      )}

      {/* Built for everyone */}
      <div className="mt-16">
        <span className="text-xs tracking-[0.2em] uppercase font-bold text-accent">For everyone who grows</span>
        <h2 className="font-serif text-3xl font-semibold mt-2 mb-6">One ecosystem, every scale.</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {segments.map((s) => (
            <div key={s.title} className="bg-card rounded-2xl border border-border p-7 hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
              <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                <s.icon className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <h3 className="font-serif text-xl font-semibold mb-2">{s.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Impact table */}
      <div className="mt-12 bg-card rounded-3xl border border-border overflow-hidden">
        <div className="p-8 border-b border-border">
          <span className="text-xs tracking-[0.2em] uppercase font-bold text-accent">Expected Impact</span>
          <h3 className="font-serif text-2xl sm:text-3xl font-semibold mt-2">Measurable outcomes for growers.</h3>
        </div>
        <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 divide-border">
          {impactTable.map((r, i) => (
            <div key={r.area} className={`flex items-center justify-between px-8 py-5 hover:bg-muted/40 transition-colors ${i % 2 === 0 ? "sm:border-r border-border" : ""} border-b border-border`}>
              <span className="font-medium">{r.area}</span>
              <span className="font-serif text-xl font-semibold text-primary">{r.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, highlight }) {
  return (
    <div>
      <div className={`font-serif text-2xl sm:text-3xl font-semibold ${highlight ? "text-accent" : ""}`}>{value}</div>
      <p className="text-xs text-white/70 uppercase tracking-wider">{label}</p>
    </div>
  );
}

/* ---------------- Overview ---------------- */
const STAGES = ["Seedling", "Vegetative", "Tasseling", "Flowering", "Fruiting", "Grain Fill", "Mature"];

function Overview({ fields, reload }) {
  const moistureColor = (m) => (m >= 30 ? "bg-chart-1" : m >= 22 ? "bg-accent" : "bg-destructive");
  const chartData = fields.map((f) => ({ name: f.name, Yield: f.yield_forecast_tons, Health: f.health, NDVI: Math.round(f.ndvi * 100) }));
  const blank = { name: "", crop: "Corn", emoji: "🌽", area_acres: 80, growth_stage: "Vegetative", soil_moisture: 35, health: 80 };
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null); // field id when editing
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(blank);
  const [activity, setActivity] = useState([]);

  const loadActivity = useCallback(() => {
    api.get("/farm/activity").then((r) => setActivity(r.data)).catch(() => {});
  }, []);
  useEffect(() => { loadActivity(); }, [loadActivity, fields.length]);

  const openAdd = () => { setEditing(null); setForm(blank); setShowModal(true); };
  const openEdit = (f) => {
    setEditing(f.id);
    setForm({ name: f.name, crop: f.crop, emoji: f.emoji, area_acres: f.area_acres, growth_stage: f.growth_stage, soil_moisture: f.soil_moisture, health: f.health });
    setShowModal(true);
  };

  const saveField = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, area_acres: Number(form.area_acres) };
      if (editing) {
        await api.put(`/farm/fields/${editing}`, payload);
        toast.success(`${form.name} updated`);
      } else {
        await api.post("/farm/fields", payload);
        toast.success("Field added to your farm 🌾");
      }
      await reload();
      loadActivity();
      setShowModal(false);
      setForm(blank);
      setEditing(null);
    } catch {
      toast.error(editing ? "Couldn't update the field." : "Couldn't add the field.");
    } finally {
      setSaving(false);
    }
  };

  const removeField = async (f) => {
    try {
      await api.delete(`/farm/fields/${f.id}`);
      await reload();
      loadActivity();
      toast.success(`${f.name} removed`);
    } catch {
      toast.error("Couldn't remove the field.");
    }
  };

  return (
    <div data-testid="farm-overview" className="space-y-6">
      <FarmBriefing />

      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-serif text-2xl font-semibold">Your fields</h3>
          <p className="text-sm text-muted-foreground">{fields.length} field{fields.length !== 1 ? "s" : ""} · live, editable &amp; saved to your account</p>
        </div>
        <button
          onClick={openAdd}
          data-testid="field-add-btn"
          className="bg-primary text-primary-foreground rounded-full px-5 py-2.5 text-sm font-medium hover:bg-primary/90 transition-all duration-300 flex items-center gap-2"
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} /> Add field
        </button>
      </div>

      {fields.length > 0 && (
        <div className="bg-card rounded-2xl border border-border p-6">
          <h3 className="font-serif text-xl font-semibold mb-1">Field analytics</h3>
          <p className="text-sm text-muted-foreground mb-4">Yield forecast (tons) vs. crop health &amp; satellite vegetation index per field</p>
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={chartData} margin={{ left: -10, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(42 14% 87%)" vertical={false} />
              <XAxis dataKey="name" stroke="hsl(100 7% 38%)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="hsl(100 7% 38%)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(42 14% 87%)" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Yield" fill="hsl(103 23% 33%)" radius={[6, 6, 0, 0]} barSize={36} />
              <Line type="monotone" dataKey="Health" stroke="hsl(30 42% 60%)" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="NDVI" stroke="hsl(140 35% 38%)" strokeWidth={2} strokeDasharray="5 3" dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {fields.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-2xl border border-dashed border-border">
          <Sprout className="h-12 w-12 mx-auto mb-4 text-secondary animate-sway" strokeWidth={1.5} />
          <p className="font-serif text-2xl font-semibold">No fields yet</p>
          <p className="text-muted-foreground mt-2">Add your first field to start managing your farm.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {fields.map((f, i) => (
            <div key={f.id} data-testid={`field-card-${i}`} style={{ animationDelay: `${i * 50}ms` }} className="bg-card rounded-2xl border border-border p-6 animate-float-up hover:shadow-lg transition-all duration-300">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{f.emoji}</span>
                  <div>
                    <h3 className="font-serif text-2xl font-semibold">{f.name}</h3>
                    <p className="text-sm text-muted-foreground">{f.crop} · {f.area_acres} acres · {f.growth_stage}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold rounded-full px-3 py-1 ${statusStyle[f.status]}`}>{f.status}</span>
                  <button onClick={() => openEdit(f)} data-testid={`field-edit-${i}`} className="text-muted-foreground hover:text-primary transition-colors">
                    <Pencil className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                  <button onClick={() => removeField(f)} data-testid={`field-delete-${i}`} className="text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mt-5">
                <Metric icon={Leaf} label="Health" value={`${f.health}%`} />
                <Metric icon={Satellite} label="NDVI" value={f.ndvi} />
                <Metric icon={Sprout} label="Yield" value={`${f.yield_forecast_tons}t`} />
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-muted-foreground flex items-center gap-1.5"><Droplets className="h-4 w-4" strokeWidth={1.5} /> Soil moisture</span>
                  <span className="font-medium">{f.soil_moisture}%</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${moistureColor(f.soil_moisture)}`} style={{ width: `${f.soil_moisture}%` }} />
                </div>
              </div>

              <div className="mt-4 bg-primary/5 rounded-xl p-3 flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-primary mt-0.5 shrink-0" strokeWidth={1.5} />
                <p className="text-sm text-foreground/80">{f.ai_note}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {activity.length > 0 && (
        <div className="bg-card rounded-2xl border border-border p-6" data-testid="farm-activity">
          <div className="flex items-center gap-2 mb-4">
            <History className="h-5 w-5 text-primary" strokeWidth={1.5} />
            <h3 className="font-serif text-xl font-semibold">Recent activity</h3>
          </div>
          <div className="space-y-3">
            {activity.slice(0, 8).map((a) => (
              <div key={a.id} className="flex items-start gap-3 text-sm">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-primary/60 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-foreground/90">{a.message}</p>
                  <p className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6" onClick={() => setShowModal(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={saveField} data-testid="field-add-modal" className="bg-card w-full max-w-md rounded-t-3xl sm:rounded-3xl p-8 animate-float-up max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl font-semibold">{editing ? "Edit field" : "Add a field"}</h2>
              <button type="button" onClick={() => setShowModal(false)}><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="flex gap-3">
                <input value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} maxLength={2} className="w-16 text-center text-2xl rounded-xl border border-border bg-card py-2" />
                <input data-testid="field-form-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Field name (e.g. North Field)" className="flex-1 rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })} placeholder="Crop" className="rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
                <input type="number" min="1" value={form.area_acres} onChange={(e) => setForm({ ...form, area_acres: e.target.value })} placeholder="Acres" className="rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              </div>
              <div className="flex flex-wrap gap-2">
                {STAGES.map((s) => (
                  <button type="button" key={s} onClick={() => setForm({ ...form, growth_stage: s })} className={`text-xs rounded-full px-3 py-1.5 border transition-all ${form.growth_stage === s ? "bg-primary text-primary-foreground border-primary" : "border-border"}`}>{s}</button>
                ))}
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider font-bold text-muted-foreground">Soil moisture: {form.soil_moisture}%</label>
                <input type="range" min="5" max="60" value={form.soil_moisture} onChange={(e) => setForm({ ...form, soil_moisture: Number(e.target.value) })} className="w-full accent-[#4A6741]" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider font-bold text-muted-foreground">Crop health: {form.health}%</label>
                <input type="range" min="20" max="100" value={form.health} onChange={(e) => setForm({ ...form, health: Number(e.target.value) })} className="w-full accent-[#4A6741]" />
              </div>
              <button type="submit" disabled={saving} data-testid="field-form-submit" className="w-full bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-60">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} {editing ? "Save changes" : "Add field"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="bg-muted/40 rounded-xl p-3 text-center">
      <Icon className="h-4 w-4 mx-auto text-primary mb-1" strokeWidth={1.5} />
      <div className="font-semibold">{value}</div>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

/* ---------------- Irrigation ---------------- */
function Irrigation({ fields }) {
  const [moisture, setMoisture] = useState(() => Object.fromEntries(fields.map((f) => [f.id, f.soil_moisture])));
  const [busy, setBusy] = useState(null);
  const [question, setQuestion] = useState("");
  const [advice, setAdvice] = useState("");
  const [thinking, setThinking] = useState(false);
  const [wx, setWx] = useState(null);

  useEffect(() => {
    api.get("/weather").then((r) => setWx(r.data)).catch(() => {});
  }, []);

  const irrigate = async (field) => {
    setBusy(field.id);
    try {
      const res = await api.post("/farm/irrigate", { field_id: field.id, inches: 0.8 });
      setMoisture((m) => ({ ...m, [field.id]: res.data.new_soil_moisture }));
      toast.success(`${field.name}: ${res.data.water_used_gal.toLocaleString()} gal scheduled precisely where needed.`);
    } catch {
      toast.error("Irrigation command failed.");
    } finally {
      setBusy(null);
    }
  };

  const askAdvisor = async () => {
    if (!question.trim()) return;
    setThinking(true);
    setAdvice("");
    const wxCtx = wx ? ` Local weather: ${wx.temp_f}°F, ${wx.condition}, ${wx.rain_chance}% rain chance today at ${wx.location}.` : "";
    try {
      const res = await api.post("/ai/farm-advisor", { question, field_context: `Corn, soybeans, wheat and apple orchard with variable soil moisture.${wxCtx}` });
      setAdvice(res.data.reply);
    } catch {
      toast.error("Advisor unavailable.");
    } finally {
      setThinking(false);
    }
  };

  const wxIcon = { sun: Sun, cloud: Cloud, "cloud-rain": CloudRain };

  return (
    <div className="space-y-6" data-testid="farm-irrigation">
      {wx && (
        <div className="bg-card rounded-2xl border border-border p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <CloudRain className="h-5 w-5 text-primary" strokeWidth={1.5} />
              <div>
                <h3 className="font-serif text-lg font-semibold leading-tight">Weather-driven irrigation</h3>
                <p className="text-xs text-muted-foreground flex items-center gap-2">
                  {wx.location} · {wx.temp_f}°F {wx.condition}
                  {wx.source === "live" && <span className="rounded-full bg-chart-1/15 text-chart-1 px-2 py-0.5 font-medium">Live</span>}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><Thermometer className="h-4 w-4" strokeWidth={1.5} />{wx.temp_f}°F</span>
              <span className="flex items-center gap-1.5"><Droplets className="h-4 w-4" strokeWidth={1.5} />{wx.humidity}%</span>
              <span className="flex items-center gap-1.5"><Wind className="h-4 w-4" strokeWidth={1.5} />{wx.wind_mph} mph</span>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-2 mb-4">
            {wx.forecast.map((d, i) => {
              const Icon = wxIcon[d.icon] || Sun;
              return (
                <div key={i} className="bg-muted/40 rounded-xl py-2.5 text-center">
                  <p className="text-xs text-muted-foreground">{d.day}</p>
                  <Icon className="h-4 w-4 mx-auto my-1 text-primary" strokeWidth={1.5} />
                  <p className="text-xs font-medium">{d.high}°/{d.low}°</p>
                  <p className="text-[11px] text-accent">{d.rain}%</p>
                </div>
              );
            })}
          </div>
          <div className="bg-primary/5 rounded-xl p-3 flex items-start gap-2">
            <Sparkles className="h-4 w-4 text-primary mt-0.5 shrink-0" strokeWidth={1.5} />
            <p className="text-sm text-foreground/80">{wx.watering_tip}</p>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
      <div className="space-y-4">
        {fields.map((f) => {
          const m = moisture[f.id];
          const low = m < 22;
          return (
            <div key={f.id} className="bg-card rounded-2xl border border-border p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-medium flex items-center gap-2">{f.emoji} {f.name}</h3>
                <span className={`text-sm font-semibold ${low ? "text-destructive" : "text-chart-1"}`}>{m}% moisture</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden my-3">
                <div className={`h-full rounded-full transition-all duration-700 ${low ? "bg-destructive" : m < 30 ? "bg-accent" : "bg-chart-1"}`} style={{ width: `${m}%` }} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Gauge className="h-3.5 w-3.5" strokeWidth={1.5} /> Target 30–45% · {f.soil_temp_f}°F soil
                </span>
                <button
                  onClick={() => irrigate(f)}
                  disabled={busy === f.id}
                  data-testid={`irrigate-${f.id}`}
                  className="text-sm bg-primary text-primary-foreground rounded-full px-4 py-1.5 hover:bg-primary/90 transition-colors flex items-center gap-1.5 disabled:opacity-60"
                >
                  {busy === f.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Droplets className="h-3.5 w-3.5" strokeWidth={1.5} />}
                  Irrigate
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-card rounded-2xl border border-border p-6 h-fit">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="h-5 w-5 text-primary" strokeWidth={1.5} />
          <h3 className="font-serif text-xl font-semibold">AI Agronomy Advisor</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-4">Ask anything about irrigation, soil, pests or harvest timing.</p>
        <div className="flex gap-2">
          <input
            data-testid="farm-advisor-input"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && askAdvisor()}
            placeholder="e.g. How do I reduce nitrogen runoff on the wheat field?"
            className="flex-1 rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
          <button onClick={askAdvisor} disabled={thinking} data-testid="farm-advisor-send" className="bg-primary text-primary-foreground rounded-xl px-4 hover:bg-primary/90 transition-colors disabled:opacity-60">
            {thinking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" strokeWidth={1.5} />}
          </button>
        </div>
        {advice && (
          <div className="mt-4 bg-muted/50 rounded-xl p-4 text-sm whitespace-pre-wrap leading-relaxed animate-float-up">{advice}</div>
        )}
        {!advice && !thinking && (
          <div className="mt-4 text-xs text-muted-foreground space-y-1">
            <p>Try: "When should I harvest the corn?"</p>
            <p>Try: "Best cover crop after soybeans?"</p>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}

/* ---------------- Connectivity (satellite + offline) ---------------- */
function Connectivity() {
  const [mode, setMode] = useState("online"); // online | offline
  const [syncing, setSyncing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [synced, setSynced] = useState(null);
  const [recs, setRecs] = useState([]);
  const [log, setLog] = useState([]);
  const [signal, setSignal] = useState(0);
  const logTimer = useRef(null);

  useEffect(() => {
    api.get("/farm/offline-recommendations").then((r) => setRecs(r.data));
    return () => clearInterval(logTimer.current);
  }, []);

  const pushLog = (line) => setLog((l) => [...l.slice(-7), { t: new Date().toLocaleTimeString(), line }]);

  const runSync = async () => {
    setSyncing(true);
    setProgress(0);
    setSynced(null);
    setLog([]);
    setSignal(1);
    const lines = [
      "Searching for LEO satellites overhead…",
      "Lock acquired · INTELSAT-37 at 28° elevation",
      "Negotiating encrypted uplink (AES-256)…",
      "Downlinking NDVI imagery for 4 fields…",
      "Receiving soil-moisture grid…",
      "Pulling weather nowcast + pest risk model…",
      "Updating on-device edge AI models…",
    ];
    let li = 0;
    pushLog(lines[li++]);
    clearInterval(logTimer.current);
    logTimer.current = setInterval(() => {
      if (li < lines.length) pushLog(lines[li++]);
      setSignal((s) => Math.min(4, s + 1));
    }, 380);
    const bar = setInterval(() => setProgress((p) => Math.min(95, p + 7)), 120);
    try {
      const res = await api.post("/farm/satellite-sync");
      clearInterval(bar);
      setProgress(100);
      setTimeout(() => {
        clearInterval(logTimer.current);
        setSignal(4);
        pushLog(`Sync complete · ${res.data.total_kb} KB · ${res.data.latency_ms}ms`);
        setSynced(res.data);
        setSyncing(false);
        toast.success("Satellite sync complete — edge AI updated.");
      }, 500);
    } catch {
      clearInterval(bar);
      clearInterval(logTimer.current);
      setSyncing(false);
      toast.error("Satellite link failed.");
    }
  };

  const priColor = { High: "text-destructive", Medium: "text-accent", Low: "text-chart-1" };

  return (
    <div data-testid="farm-connectivity" className="space-y-6">
      {/* Status banner */}
      <div className={`rounded-2xl p-6 border transition-all duration-500 ${mode === "online" ? "bg-chart-1/10 border-chart-1/30" : "bg-accent/10 border-accent/30"}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`h-14 w-14 rounded-2xl flex items-center justify-center ${mode === "online" ? "bg-chart-1/20 text-chart-1" : "bg-accent/20 text-accent"}`}>
              {mode === "online" ? <Wifi className="h-7 w-7" strokeWidth={1.5} /> : <WifiOff className="h-7 w-7" strokeWidth={1.5} />}
            </div>
            <div>
              <p className="font-serif text-2xl font-semibold">{mode === "online" ? "Online · Cellular" : "Offline · No cellular signal"}</p>
              <p className="text-sm text-muted-foreground">
                {mode === "online"
                  ? "Connected. Live cloud AI, imagery and market feeds available."
                  : "Out of coverage. Edge AI keeps running locally — sync the rest over satellite."}
              </p>
            </div>
          </div>
          <button
            onClick={() => { setMode(mode === "online" ? "offline" : "online"); setSynced(null); setLog([]); }}
            data-testid="connectivity-toggle"
            className="rounded-full border border-border px-5 py-2.5 text-sm hover:bg-card transition-colors"
          >
            Simulate {mode === "online" ? "losing signal" : "regaining signal"}
          </button>
        </div>
      </div>

      {/* Telemetry strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Telemetry icon={Signal} label="Signal" value={
          <span className="flex items-end gap-0.5 h-5">
            {[1, 2, 3, 4].map((b) => (
              <span key={b} className={`w-1.5 rounded-sm transition-all duration-300 ${signal >= b ? "bg-chart-1" : "bg-muted"}`} style={{ height: `${b * 4 + 4}px` }} />
            ))}
          </span>
        } />
        <Telemetry icon={Globe2} label="Link" value={syncing || synced ? "Satellite" : mode === "online" ? "Cellular" : "—"} />
        <Telemetry icon={Clock} label="Latency" value={synced ? `${synced.latency_ms}ms` : mode === "online" ? "42ms" : "—"} />
        <Telemetry icon={Database} label="Coverage" value="98.6%" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Satellite uplink */}
        <div className="bg-card rounded-2xl border border-border p-6">
          <div className="flex items-center gap-2 mb-1">
            <RadioTower className="h-5 w-5 text-primary" strokeWidth={1.5} />
            <h3 className="font-serif text-xl font-semibold">Satellite Uplink</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-5">
            When the internet drops, GreenGuide connects over a low-earth-orbit satellite link to pull imagery, soil and market data — then syncs your local edge device automatically.
          </p>

          <div className="relative h-44 rounded-2xl bg-[#2C332A] overflow-hidden flex items-center justify-center mb-5">
            <div className="absolute inset-0 opacity-40" style={{ backgroundImage: "radial-gradient(circle at 20% 30%, #ffffff22 0%, transparent 35%), radial-gradient(circle at 80% 60%, #C49A6C33 0%, transparent 40%), radial-gradient(circle at 50% 90%, #4A674155 0%, transparent 45%)" }} />
            {/* orbit rings */}
            <div className="absolute h-40 w-40 rounded-full border border-white/10" />
            <div className="absolute h-28 w-28 rounded-full border border-white/10" />
            <Satellite className={`h-12 w-12 text-accent z-10 ${syncing ? "animate-sway" : ""}`} strokeWidth={1.5} />
            <Tractor className="absolute bottom-4 left-6 h-8 w-8 text-white/70" strokeWidth={1.5} />
            {syncing && (
              <>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 h-24 w-px bg-gradient-to-b from-accent to-transparent animate-pulse" />
                <div className="absolute bottom-5 right-5 flex items-center gap-1.5 text-xs text-chart-1"><span className="h-2 w-2 rounded-full bg-chart-1 animate-pulse" /> transmitting</div>
              </>
            )}
          </div>

          {syncing && (
            <div className="mb-4">
              <div className="flex justify-between text-xs text-muted-foreground mb-1"><span>Receiving packets…</span><span>{progress}%</span></div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-accent rounded-full transition-all duration-150" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {/* live connection log */}
          {log.length > 0 && (
            <div className="mb-4 bg-[#1f241d] rounded-xl p-3 font-mono text-[11px] leading-relaxed text-chart-1/90 max-h-32 overflow-y-auto" data-testid="satellite-log">
              {log.map((l, i) => (
                <div key={i} className="flex gap-2"><span className="text-white/40">{l.t}</span><span>{l.line}</span></div>
              ))}
            </div>
          )}

          {synced && (
            <div className="mb-4 space-y-2 animate-float-up" data-testid="satellite-result">
              <div className="flex items-center gap-2 text-sm text-chart-1 font-medium">
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} /> {synced.total_kb} KB synced via {synced.link} · {synced.latency_ms}ms
              </div>
              <div className="grid grid-cols-2 gap-2">
                {synced.packets.map((p) => (
                  <div key={p.label} className="bg-muted/50 rounded-lg px-3 py-2 text-xs flex items-center justify-between">
                    <span>{p.label}</span><span className="text-muted-foreground">{p.size_kb}KB</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={runSync}
            disabled={syncing}
            data-testid="satellite-sync-btn"
            className="w-full bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Satellite className="h-4 w-4" strokeWidth={1.5} />}
            {syncing ? "Connecting to satellite…" : "Sync over satellite"}
          </button>
        </div>

        {/* Offline edge AI */}
        <div className="bg-card rounded-2xl border border-border p-6">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="h-5 w-5 text-primary" strokeWidth={1.5} />
            <h3 className="font-serif text-xl font-semibold">Edge AI — works offline</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-5">
            These recommendations run on-device from cached models — no internet required. Decisions never stop.
          </p>
          <div className="space-y-3">
            {recs.map((r, i) => (
              <div key={i} className="bg-muted/40 rounded-xl p-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm flex items-center gap-2">
                    {r.priority === "High" ? <AlertTriangle className="h-4 w-4 text-destructive" strokeWidth={1.5} /> : <CheckCircle2 className="h-4 w-4 text-chart-1" strokeWidth={1.5} />}
                    {r.field}
                  </span>
                  <span className={`text-xs font-semibold ${priColor[r.priority]}`}>{r.priority}</span>
                </div>
                <p className="text-sm text-foreground/80">{r.action}</p>
                <p className="text-xs text-chart-1 mt-1.5 flex items-center gap-1"><ArrowUpRight className="h-3 w-3" /> {r.saves}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Telemetry({ icon: Icon, label, value }) {
  return (
    <div className="bg-card rounded-2xl border border-border p-4 flex items-center gap-3">
      <Icon className="h-5 w-5 text-primary shrink-0" strokeWidth={1.5} />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <div className="font-semibold text-sm">{value}</div>
      </div>
    </div>
  );
}

/* ---------------- Market ---------------- */
function Market({ market }) {
  return (
    <div data-testid="farm-market" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {market.map((m, i) => {
        const up = m.change_pct >= 0;
        const demandColor = { High: "bg-chart-1/15 text-chart-1", Medium: "bg-accent/20 text-accent", Low: "bg-muted text-muted-foreground" };
        return (
          <div key={m.crop} style={{ animationDelay: `${i * 50}ms` }} className="bg-card rounded-2xl border border-border p-6 animate-float-up hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold flex items-center gap-2">{m.emoji} {m.crop}</h3>
              <span className={`text-xs font-semibold rounded-full px-2.5 py-1 ${demandColor[m.demand]}`}>{m.demand} demand</span>
            </div>
            <div className="flex items-end justify-between mt-4">
              <div>
                <div className="font-serif text-3xl font-semibold">${m.price.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">per {m.unit}</p>
              </div>
              <span className={`flex items-center gap-1 text-sm font-medium ${up ? "text-chart-1" : "text-destructive"}`}>
                {up ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                {up ? "+" : ""}{m.change_pct}%
              </span>
            </div>
            <div className="h-12 mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={m.trend.map((v, idx) => ({ idx, v }))}>
                  <Line type="monotone" dataKey="v" stroke={up ? "hsl(103 23% 33%)" : "hsl(0 39% 48%)"} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 pt-3 border-t border-border flex items-center gap-2 text-sm text-muted-foreground">
              <Building2 className="h-4 w-4" strokeWidth={1.5} /> Top buyer: <span className="text-foreground font-medium">{m.buyer}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
