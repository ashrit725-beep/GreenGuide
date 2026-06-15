import { useState } from "react";
import { FlaskConical, Loader2, Sparkles, Leaf, Recycle, Mountain, ShoppingBag, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import api from "../lib/api";
import { PageHeader } from "../components/ui-bits";

const SOILS = ["Loam", "Sandy", "Clay", "Silty", "Peaty", "Chalky", "Unknown"];
const GOALS = ["healthy growth", "more flowers", "bigger fruit", "stronger roots", "leafy greens"];

export default function Nutrition() {
  const [plantName, setPlantName] = useState("");
  const [soil, setSoil] = useState("Loam");
  const [goal, setGoal] = useState("healthy growth");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const advise = async () => {
    if (!plantName.trim()) {
      toast.error("Enter a plant name first.");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await api.post("/ai/nutrition", { plant_name: plantName, soil_type: soil, goal });
      setResult(res.data);
    } catch {
      toast.error("Couldn't fetch recommendations.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Nutrition Advisor"
        icon={FlaskConical}
        title="Feed your soil, not just your plant."
        subtitle="Get the right fertilizer, compost, soil amendments and organic alternatives — plus where to buy them locally."
      />

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-card rounded-2xl border border-border p-8 space-y-5 h-fit">
          <div>
            <label className="text-sm font-medium">Plant</label>
            <input
              data-testid="nutrition-plant-input"
              value={plantName}
              onChange={(e) => setPlantName(e.target.value)}
              placeholder="e.g. Tomato"
              className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Soil type</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {SOILS.map((s) => (
                <button
                  key={s}
                  onClick={() => setSoil(s)}
                  data-testid={`nutrition-soil-${s.toLowerCase()}`}
                  className={`text-sm rounded-full px-4 py-1.5 border transition-all duration-300 ${
                    soil === s ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Goal</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {GOALS.map((g) => (
                <button
                  key={g}
                  onClick={() => setGoal(g)}
                  className={`text-sm rounded-full px-4 py-1.5 border capitalize transition-all duration-300 ${
                    goal === g ? "bg-accent text-white border-accent" : "border-border hover:bg-muted"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={advise}
            disabled={loading}
            data-testid="nutrition-advise-btn"
            className="w-full bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" strokeWidth={1.5} />}
            {loading ? "Mixing the formula…" : "Get nutrition plan"}
          </button>
        </div>

        <div className="space-y-5">
          {!result && !loading && (
            <div className="bg-card rounded-2xl border border-border p-8 h-full flex flex-col items-center justify-center text-center text-muted-foreground py-16">
              <FlaskConical className="h-10 w-10 mb-4 text-secondary" strokeWidth={1.5} />
              <p>Your tailored nutrition plan will appear here.</p>
            </div>
          )}
          {loading && (
            <div className="bg-card rounded-2xl border border-border p-8 flex flex-col items-center justify-center text-center text-muted-foreground py-16">
              <Loader2 className="h-10 w-10 mb-4 text-primary animate-spin" />
              <p>Balancing nutrients…</p>
            </div>
          )}
          {result && (
            <div data-testid="nutrition-result" className="space-y-4 animate-float-up">
              <div className="bg-card rounded-2xl border border-border p-6">
                <div className="flex items-center gap-2 mb-2">
                  <Leaf className="h-5 w-5 text-primary" strokeWidth={1.5} />
                  <h3 className="font-serif text-xl font-semibold">Fertilizer</h3>
                </div>
                <p className="text-sm text-muted-foreground">{result.fertilizer}</p>
                {result.npk_ratio && (
                  <span className="inline-block mt-3 text-xs bg-primary/10 text-primary font-semibold rounded-full px-3 py-1">
                    NPK {result.npk_ratio}
                  </span>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-card rounded-2xl border border-border p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Recycle className="h-5 w-5 text-chart-1" strokeWidth={1.5} />
                    <h3 className="font-medium">Compost</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">{result.compost}</p>
                </div>
                <div className="bg-card rounded-2xl border border-border p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <CalendarClock className="h-5 w-5 text-accent" strokeWidth={1.5} />
                    <h3 className="font-medium">Schedule</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">{result.schedule}</p>
                </div>
              </div>

              <div className="bg-card rounded-2xl border border-border p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Mountain className="h-5 w-5 text-secondary" strokeWidth={1.5} />
                  <h3 className="font-medium">Soil amendments & organic alternatives</h3>
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  {(result.soil_amendments || []).map((a, i) => (
                    <span key={i} className="text-xs bg-muted rounded-full px-3 py-1">{a}</span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(result.organic_alternatives || []).map((a, i) => (
                    <span key={i} className="text-xs bg-chart-1/15 text-chart-1 rounded-full px-3 py-1">🌱 {a}</span>
                  ))}
                </div>
              </div>

              {result.where_to_buy?.length > 0 && (
                <div className="bg-card rounded-2xl border border-border p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <ShoppingBag className="h-5 w-5 text-accent" strokeWidth={1.5} />
                    <h3 className="font-medium">Where to buy</h3>
                  </div>
                  <ul className="space-y-1.5 text-sm text-muted-foreground">
                    {result.where_to_buy.map((w, i) => <li key={i}>• {w}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
