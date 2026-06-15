import { useEffect, useState } from "react";
import { BookOpen, Search, Sun, Droplets, Mountain, Sprout, Bug, Users, Clock, X, Leaf } from "lucide-react";
import api from "../lib/api";
import { PageHeader } from "../components/ui-bits";

const SEASONS = ["All", "Spring", "Summer", "Fall", "Winter"];
const seasonColor = {
  Spring: "bg-chart-1/15 text-chart-1",
  Summer: "bg-accent/20 text-accent",
  Fall: "bg-chart-5/20 text-chart-5",
  Winter: "bg-secondary/30 text-primary",
};

export default function Encyclopedia() {
  const [plants, setPlants] = useState([]);
  const [search, setSearch] = useState("");
  const [season, setSeason] = useState("All");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      api.get("/plants", { params: { search, season } }).then((res) => setPlants(res.data));
    }, 250);
    return () => clearTimeout(t);
  }, [search, season]);

  return (
    <div>
      <PageHeader
        eyebrow="Plant Encyclopedia"
        icon={BookOpen}
        title="Know every plant, by heart."
        subtitle="Sunlight, water, soil, nutrients, companions, harvest time and seasonal tags — everything in one calm library."
      />

      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
          <input
            data-testid="encyclopedia-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search plants…"
            className="w-full rounded-full border border-border bg-card pl-11 pr-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {SEASONS.map((s) => (
            <button
              key={s}
              onClick={() => setSeason(s)}
              data-testid={`season-filter-${s.toLowerCase()}`}
              className={`text-sm rounded-full px-4 py-2 border transition-all duration-300 ${
                season === s ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {plants.map((p, i) => (
          <button
            key={p.id}
            onClick={() => setSelected(p)}
            data-testid={`plant-card-${p.id}`}
            style={{ animationDelay: `${i * 40}ms` }}
            className="text-left bg-card rounded-2xl border border-border overflow-hidden hover:-translate-y-1 hover:shadow-lg transition-all duration-300 animate-float-up"
          >
            <div className="relative h-44 overflow-hidden">
              <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
              <span className={`absolute top-3 left-3 text-xs font-semibold rounded-full px-3 py-1 ${seasonColor[p.season]}`}>
                {p.season}
              </span>
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl font-semibold">{p.emoji} {p.name}</h3>
                <span className="text-xs bg-muted rounded-full px-2.5 py-1">{p.category}</span>
              </div>
              <p className="text-xs italic text-muted-foreground mt-0.5">{p.scientific_name}</p>
              <p className="text-sm text-muted-foreground mt-3 line-clamp-2">{p.description}</p>
            </div>
          </button>
        ))}
      </div>

      {plants.length === 0 && (
        <div className="text-center py-20 text-muted-foreground">
          <Leaf className="h-10 w-10 mx-auto mb-3 text-secondary" strokeWidth={1.5} />
          No plants match your search.
        </div>
      )}

      {/* Detail modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6"
          onClick={() => setSelected(null)}
        >
          <div
            data-testid="plant-detail-modal"
            onClick={(e) => e.stopPropagation()}
            className="bg-card w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl animate-float-up"
          >
            <div className="relative h-52">
              <img src={selected.image} alt={selected.name} className="w-full h-full object-cover rounded-t-3xl" />
              <button
                onClick={() => setSelected(null)}
                data-testid="plant-detail-close"
                className="absolute top-4 right-4 h-9 w-9 rounded-full glass flex items-center justify-center hover:bg-card transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
              <span className={`absolute bottom-4 left-4 text-xs font-semibold rounded-full px-3 py-1 ${seasonColor[selected.season]}`}>
                Best in {selected.season}
              </span>
            </div>
            <div className="p-8">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl font-semibold">{selected.emoji} {selected.name}</h2>
                <span className="text-xs bg-primary/10 text-primary rounded-full px-3 py-1">{selected.difficulty}</span>
              </div>
              <p className="text-sm italic text-muted-foreground">{selected.scientific_name}</p>
              <p className="mt-4 text-muted-foreground leading-relaxed">{selected.description}</p>

              <div className="grid sm:grid-cols-2 gap-4 mt-6">
                <Detail icon={Sun} label="Sunlight" value={selected.sunlight} />
                <Detail icon={Droplets} label="Water" value={selected.water} />
                <Detail icon={Mountain} label="Soil type" value={selected.soil_type} />
                <Detail icon={Sprout} label="Nutrients" value={selected.nutrients} />
                <Detail icon={Clock} label="Fertilizer schedule" value={selected.fertilizer_schedule} />
                <Detail icon={Clock} label="Harvest time" value={selected.harvest_time} />
              </div>

              <div className="mt-6">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-accent mb-2">
                  <Bug className="h-4 w-4" strokeWidth={1.5} /> Common problems
                </p>
                <div className="flex flex-wrap gap-2">
                  {selected.common_problems.map((c) => (
                    <span key={c} className="text-xs bg-destructive/10 text-destructive rounded-full px-3 py-1">{c}</span>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-accent mb-2">
                  <Users className="h-4 w-4" strokeWidth={1.5} /> Companion plants
                </p>
                <div className="flex flex-wrap gap-2">
                  {selected.companion_plants.map((c) => (
                    <span key={c} className="text-xs bg-chart-1/15 text-chart-1 rounded-full px-3 py-1">{c}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="bg-muted/40 rounded-xl p-4">
      <p className="flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-muted-foreground mb-1">
        <Icon className="h-4 w-4 text-primary" strokeWidth={1.5} /> {label}
      </p>
      <p className="text-sm">{value}</p>
    </div>
  );
}
