import { useEffect, useState } from "react";
import { MapPin, Star, Phone, Clock, Navigation, Loader2 } from "lucide-react";
import api from "../lib/api";
import { PageHeader } from "../components/ui-bits";

const SUPPLIES = ["All", "Soil", "Compost", "Fertilizer", "Organic Fertilizer", "Seedlings", "Seeds", "Tools"];

export default function StoreFinder() {
  const [stores, setStores] = useState([]);
  const [supply, setSupply] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get("/stores", { params: { supply } }).then((res) => setStores(res.data)).finally(() => setLoading(false));
  }, [supply]);

  return (
    <div>
      <PageHeader
        eyebrow="Local Store Finder"
        icon={MapPin}
        title="Supplies, grown locally."
        subtitle="Discover nearby nurseries, garden centers and compost suppliers for everything your garden needs."
      />

      <div className="flex flex-wrap gap-2 mb-8">
        {SUPPLIES.map((s) => (
          <button
            key={s}
            onClick={() => setSupply(s)}
            data-testid={`store-filter-${s.toLowerCase().replace(/\s+/g, "-")}`}
            className={`text-sm rounded-full px-4 py-2 border transition-all duration-300 ${
              supply === s ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {stores.map((s, i) => (
            <div
              key={s.id}
              data-testid={`store-card-${i}`}
              style={{ animationDelay: `${i * 50}ms` }}
              className="bg-card rounded-2xl border border-border overflow-hidden hover:-translate-y-1 hover:shadow-lg transition-all duration-300 animate-float-up flex flex-col sm:flex-row"
            >
              <img src={s.image} alt={s.name} className="w-full sm:w-40 h-40 object-cover" />
              <div className="p-6 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-xl font-semibold">{s.name}</h3>
                    <p className="text-xs text-accent font-medium">{s.type}</p>
                  </div>
                  <span className="flex items-center gap-1 text-sm bg-chart-1/15 text-chart-1 rounded-full px-2.5 py-1">
                    <Star className="h-3.5 w-3.5 fill-current" /> {s.rating}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                  <p className="flex items-center gap-2"><Navigation className="h-4 w-4" strokeWidth={1.5} /> {s.distance_mi} mi · {s.address}</p>
                  <p className="flex items-center gap-2"><Phone className="h-4 w-4" strokeWidth={1.5} /> {s.phone}</p>
                  <p className="flex items-center gap-2 text-chart-1"><Clock className="h-4 w-4" strokeWidth={1.5} /> {s.hours}</p>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-4">
                  {s.supplies.map((sup) => (
                    <span key={sup} className="text-xs bg-muted rounded-full px-2.5 py-1">{sup}</span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
