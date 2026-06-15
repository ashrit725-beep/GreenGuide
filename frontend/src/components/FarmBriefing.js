import { useState } from "react";
import { Sparkles, Loader2, Sun, Cloud, CloudRain, Droplets, Wind, Thermometer, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import api from "../lib/api";

const wxIcon = { sun: Sun, cloud: Cloud, "cloud-rain": CloudRain };

export default function FarmBriefing() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  const generate = async () => {
    setLoading(true);
    try {
      const res = await api.post("/farm/briefing");
      setData(res.data);
    } catch {
      toast.error("Couldn't generate the briefing. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const wx = data?.weather;

  return (
    <div data-testid="farm-briefing" className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/8 via-card to-card p-6 sm:p-7">
      <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-primary/10 blur-2xl" />
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Sparkles className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="font-serif text-xl sm:text-2xl font-semibold leading-tight">AI Farm Briefing</h3>
            <p className="text-sm text-muted-foreground">Live weather + your field data, distilled into today's plan.</p>
          </div>
        </div>
        <button
          onClick={generate}
          disabled={loading}
          data-testid="briefing-generate-btn"
          className="shrink-0 bg-primary text-primary-foreground rounded-full px-5 py-2.5 text-sm font-medium hover:bg-primary/90 transition-all duration-300 flex items-center gap-2 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : data ? <RefreshCw className="h-4 w-4" strokeWidth={1.5} /> : <Sparkles className="h-4 w-4" strokeWidth={1.5} />}
          {data ? "Refresh" : "Generate today's briefing"}
        </button>
      </div>

      {wx && (
        <div className="relative flex flex-wrap items-center gap-x-5 gap-y-2 mb-4 text-sm">
          <span className="font-medium">{wx.location}</span>
          <span className="flex items-center gap-1.5 text-muted-foreground"><Thermometer className="h-4 w-4" strokeWidth={1.5} />{wx.temp_f}°F · {wx.condition}</span>
          <span className="flex items-center gap-1.5 text-muted-foreground"><Droplets className="h-4 w-4" strokeWidth={1.5} />{wx.humidity}% RH</span>
          <span className="flex items-center gap-1.5 text-muted-foreground"><Wind className="h-4 w-4" strokeWidth={1.5} />{wx.wind_mph} mph</span>
          {wx.source === "live" && <span className="text-xs rounded-full bg-chart-1/15 text-chart-1 px-2.5 py-0.5 font-medium">Live data</span>}
        </div>
      )}

      {wx?.forecast && (
        <div className="relative grid grid-cols-7 gap-2 mb-5">
          {wx.forecast.map((d, i) => {
            const Icon = wxIcon[d.icon] || Sun;
            return (
              <div key={i} className="bg-card/70 rounded-xl border border-border py-2.5 text-center">
                <p className="text-xs text-muted-foreground">{d.day}</p>
                <Icon className="h-4 w-4 mx-auto my-1 text-primary" strokeWidth={1.5} />
                <p className="text-xs font-medium">{d.high}°</p>
                <p className="text-[11px] text-muted-foreground">{d.rain}%</p>
              </div>
            );
          })}
        </div>
      )}

      {loading && !data && (
        <div className="relative flex items-center gap-2 text-sm text-muted-foreground py-2">
          <Loader2 className="h-4 w-4 animate-spin" /> Reading sensors, pulling weather and thinking…
        </div>
      )}

      {data?.briefing && (
        <div data-testid="briefing-text" className="relative bg-card/80 rounded-2xl border border-border p-5 text-sm leading-relaxed whitespace-pre-wrap animate-float-up">
          {data.briefing}
        </div>
      )}

      {!data && !loading && (
        <p className="relative text-sm text-muted-foreground">Tap generate for a prioritized, field-by-field action plan for today.</p>
      )}
    </div>
  );
}
