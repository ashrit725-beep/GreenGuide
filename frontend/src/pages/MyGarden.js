import { useEffect, useState } from "react";
import { Sprout, Plus, Trash2, Droplets, Heart, X, Loader2, StickyNote, Sun, CloudRain, Wind } from "lucide-react";
import { toast } from "sonner";
import api from "../lib/api";
import { PageHeader } from "../components/ui-bits";

const STAGES = ["Seedling", "Vegetative", "Flowering", "Fruiting", "Mature"];

export default function MyGarden() {
  const [plants, setPlants] = useState([]);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", species: "", emoji: "🌱", growth_stage: "Seedling", watering_schedule: "Every 3 days", notes: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [g, w] = await Promise.all([api.get("/garden"), api.get("/weather")]);
      setPlants(g.data);
      setWeather(w.data);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post("/garden", form);
      setPlants((p) => [res.data, ...p]);
      setShowAdd(false);
      setForm({ name: "", species: "", emoji: "🌱", growth_stage: "Seedling", watering_schedule: "Every 3 days", notes: "" });
      toast.success("Plant added to your garden 🌱");
    } catch {
      toast.error("Couldn't add plant.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    setPlants((p) => p.filter((x) => x.id !== id));
    try { await api.delete(`/garden/${id}`); toast.success("Removed"); }
    catch { toast.error("Couldn't remove"); load(); }
  };

  const updateHealth = async (plant, delta) => {
    const next = Math.max(0, Math.min(100, (plant.health_score || 0) + delta));
    setPlants((p) => p.map((x) => (x.id === plant.id ? { ...x, health_score: next } : x)));
    try { await api.put(`/garden/${plant.id}`, { health_score: next }); } catch { load(); }
  };

  const healthColor = (h) => (h >= 80 ? "text-chart-1" : h >= 55 ? "text-accent" : "text-destructive");

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <PageHeader
          eyebrow="My Garden"
          icon={Sprout}
          title="Your living, growing collection."
          subtitle="Track every plant's growth stage, health, watering schedule and notes — all in one place."
        />
        <button
          onClick={() => setShowAdd(true)}
          data-testid="garden-add-btn"
          className="shrink-0 mb-8 bg-primary text-primary-foreground rounded-full px-6 py-3 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center gap-2"
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} /> Add plant
        </button>
      </div>

      {/* Weather strip */}
      {weather && (
        <div data-testid="garden-weather" className="bg-card rounded-2xl border border-border p-5 mb-8 flex flex-col lg:flex-row lg:items-center gap-5">
          <div className="flex items-center gap-4">
            <Sun className="h-10 w-10 text-accent" strokeWidth={1.5} />
            <div>
              <p className="font-serif text-2xl font-semibold">{weather.temp_f}°F · {weather.condition}</p>
              <p className="text-sm text-muted-foreground">{weather.location}</p>
            </div>
          </div>
          <div className="flex gap-5 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><Droplets className="h-4 w-4" strokeWidth={1.5} /> {weather.humidity}%</span>
            <span className="flex items-center gap-1.5"><Wind className="h-4 w-4" strokeWidth={1.5} /> {weather.wind_mph} mph</span>
            <span className="flex items-center gap-1.5"><CloudRain className="h-4 w-4" strokeWidth={1.5} /> {weather.rain_chance}% rain</span>
          </div>
          <div className="lg:ml-auto bg-chart-1/10 text-chart-1 rounded-xl px-4 py-2 text-sm flex items-center gap-2 max-w-md">
            <Droplets className="h-4 w-4 shrink-0" strokeWidth={1.5} /> {weather.watering_tip}
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : plants.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-2xl border border-dashed border-border">
          <Sprout className="h-12 w-12 mx-auto mb-4 text-secondary animate-sway" strokeWidth={1.5} />
          <p className="font-serif text-2xl font-semibold">Your garden is empty</p>
          <p className="text-muted-foreground mt-2">Add your first plant or scan one to get started.</p>
          <button onClick={() => setShowAdd(true)} className="mt-6 bg-primary text-primary-foreground rounded-full px-6 py-3 font-medium hover:bg-primary/90 transition-all">
            Add your first plant
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {plants.map((p, i) => (
            <div
              key={p.id}
              data-testid={`garden-plant-${i}`}
              style={{ animationDelay: `${i * 40}ms` }}
              className="bg-card rounded-2xl border border-border p-6 hover:shadow-lg transition-all duration-300 animate-float-up"
            >
              <div className="flex items-start justify-between">
                <div className="text-4xl">{p.emoji}</div>
                <button onClick={() => remove(p.id)} data-testid={`garden-delete-${i}`} className="text-muted-foreground hover:text-destructive transition-colors">
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
              <h3 className="font-serif text-2xl font-semibold mt-2">{p.name}</h3>
              {p.species && <p className="text-xs italic text-muted-foreground">{p.species}</p>}

              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Stage</span>
                  <span className="bg-muted rounded-full px-3 py-0.5 text-xs">{p.growth_stage}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-1.5"><Droplets className="h-4 w-4" strokeWidth={1.5} /> Water</span>
                  <span className="text-xs">{p.watering_schedule}</span>
                </div>
                <div>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="text-muted-foreground flex items-center gap-1.5"><Heart className="h-4 w-4" strokeWidth={1.5} /> Health</span>
                    <span className={`font-semibold ${healthColor(p.health_score)}`}>{p.health_score}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-chart-1 rounded-full transition-all duration-500" style={{ width: `${p.health_score}%` }} />
                  </div>
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => updateHealth(p, 5)} data-testid={`garden-water-${i}`} className="flex-1 text-xs bg-chart-1/10 text-chart-1 rounded-full py-1.5 hover:bg-chart-1/20 transition-colors">
                      💧 Watered (+5)
                    </button>
                    <button onClick={() => updateHealth(p, -5)} className="flex-1 text-xs bg-muted rounded-full py-1.5 hover:bg-muted/70 transition-colors">
                      Mark issue (−5)
                    </button>
                  </div>
                </div>
                {p.notes && (
                  <p className="text-xs text-muted-foreground flex items-start gap-1.5 pt-1">
                    <StickyNote className="h-3.5 w-3.5 mt-0.5 shrink-0" strokeWidth={1.5} /> {p.notes}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6" onClick={() => setShowAdd(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={add}
            data-testid="garden-add-modal"
            className="bg-card w-full max-w-md rounded-t-3xl sm:rounded-3xl p-8 animate-float-up"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl font-semibold">Add a plant</h2>
              <button type="button" onClick={() => setShowAdd(false)}><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="flex gap-3">
                <input
                  value={form.emoji}
                  onChange={(e) => setForm({ ...form, emoji: e.target.value })}
                  className="w-16 text-center text-2xl rounded-xl border border-border bg-card py-2"
                  maxLength={2}
                />
                <input
                  data-testid="garden-form-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  placeholder="Plant name"
                  className="flex-1 rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
              <input
                value={form.species}
                onChange={(e) => setForm({ ...form, species: e.target.value })}
                placeholder="Species (optional)"
                className="w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <div className="flex flex-wrap gap-2">
                {STAGES.map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => setForm({ ...form, growth_stage: s })}
                    className={`text-xs rounded-full px-3 py-1.5 border transition-all ${form.growth_stage === s ? "bg-primary text-primary-foreground border-primary" : "border-border"}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <input
                value={form.watering_schedule}
                onChange={(e) => setForm({ ...form, watering_schedule: e.target.value })}
                placeholder="Watering schedule"
                className="w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Notes (optional)"
                rows={2}
                className="w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              />
              <button
                type="submit"
                disabled={saving}
                data-testid="garden-form-submit"
                className="w-full bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Add to garden
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
