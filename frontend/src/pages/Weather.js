import { useEffect, useState } from "react";
import { CloudRain, Search, Loader2, Sun, Cloud, Droplets, Wind, Thermometer, MapPin, Sparkles } from "lucide-react";
import { toast } from "sonner";
import api, { formatApiError } from "../lib/api";
import { PageHeader } from "../components/ui-bits";

const wxIcon = { sun: Sun, cloud: Cloud, "cloud-rain": CloudRain };

const QUICK = ["Fresno, CA", "London", "Mumbai", "Nairobi", "São Paulo", "Sydney"];

export default function Weather() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [wx, setWx] = useState(null);
  const [matched, setMatched] = useState(null);

  const lookup = async (q) => {
    const term = (q ?? query).trim();
    if (!term) return;
    setLoading(true);
    try {
      const res = await api.get(`/weather/lookup`, { params: { q: term } });
      setWx(res.data.weather);
      setMatched(res.data.matched);
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail) || "Couldn't find that location.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Load a default location on first visit
    lookup("Fresno, CA");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Weather · Lookup"
        icon={CloudRain}
        title="Check the weather anywhere you grow."
        subtitle="Search any city or town for a live 7-day forecast and a smart, water-saving watering recommendation."
      />

      {/* Search */}
      <div className="bg-card rounded-2xl border border-border p-4 sm:p-5 mb-6">
        <form onSubmit={(e) => { e.preventDefault(); lookup(); }} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2 rounded-xl border border-border bg-card px-4">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.5} />
            <input
              data-testid="weather-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a city or town — e.g. Austin, Pune, Lagos"
              className="flex-1 bg-transparent py-3 text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            data-testid="weather-search-btn"
            className="bg-primary text-primary-foreground rounded-xl px-6 py-3 text-sm font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" strokeWidth={1.5} />} Search
          </button>
        </form>
        <div className="flex flex-wrap gap-2 mt-3">
          {QUICK.map((c) => (
            <button
              key={c}
              onClick={() => { setQuery(c); lookup(c); }}
              data-testid={`weather-quick-${c.toLowerCase().replace(/[^a-z]/g, "-")}`}
              className="text-xs rounded-full border border-border px-3 py-1.5 hover:bg-muted transition-colors"
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading && !wx ? (
        <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : wx ? (
        <div className="space-y-6" data-testid="weather-result">
          {/* Current */}
          <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card p-7 sm:p-9">
            <div className="absolute -top-12 -right-8 h-44 w-44 rounded-full bg-accent/10 blur-2xl" />
            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div>
                <p className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                  <MapPin className="h-4 w-4 text-primary" strokeWidth={1.5} /> {matched?.label || wx.location}
                  {wx.source === "live" && <span className="rounded-full bg-chart-1/15 text-chart-1 px-2.5 py-0.5 text-xs font-medium">Live</span>}
                </p>
                <div className="flex items-end gap-3">
                  <span className="font-serif text-6xl font-semibold leading-none">{wx.temp_f}°</span>
                  <span className="text-lg text-muted-foreground mb-1">{wx.condition}</span>
                </div>
              </div>
              <div className="flex gap-6">
                <Stat icon={Droplets} label="Humidity" value={`${wx.humidity}%`} />
                <Stat icon={Wind} label="Wind" value={`${wx.wind_mph} mph`} />
                <Stat icon={CloudRain} label="Rain" value={`${wx.rain_chance}%`} />
              </div>
            </div>
          </div>

          {/* Forecast */}
          <div className="bg-card rounded-2xl border border-border p-6">
            <h3 className="font-serif text-xl font-semibold mb-4">7-day forecast</h3>
            <div className="grid grid-cols-3 sm:grid-cols-7 gap-3">
              {wx.forecast.map((d, i) => {
                const Icon = wxIcon[d.icon] || Sun;
                return (
                  <div key={i} className="bg-muted/40 rounded-2xl py-4 text-center" data-testid={`weather-day-${i}`}>
                    <p className="text-sm text-muted-foreground">{d.day}</p>
                    <Icon className="h-7 w-7 mx-auto my-2 text-primary" strokeWidth={1.5} />
                    <p className="font-medium">{d.high}°<span className="text-muted-foreground font-normal"> / {d.low}°</span></p>
                    <p className="text-xs text-accent mt-1 flex items-center justify-center gap-1"><Droplets className="h-3 w-3" /> {d.rain}%</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Watering tip */}
          <div className="bg-primary/5 rounded-2xl border border-primary/15 p-6 flex items-start gap-3" data-testid="weather-tip">
            <div className="h-10 w-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider font-bold text-primary mb-1">Smart watering recommendation</p>
              <p className="text-foreground/85 leading-relaxed">{wx.watering_tip}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 text-muted-foreground">Search a location to see the forecast.</div>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="text-center">
      <Icon className="h-5 w-5 mx-auto text-primary mb-1" strokeWidth={1.5} />
      <div className="font-semibold">{value}</div>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
