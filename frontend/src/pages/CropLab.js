import { useState, useRef } from "react";
import {
  Microscope, Upload, Loader2, Sparkles, RotateCcw, Dna, Leaf, Award, Clock, ShieldAlert,
  Apple, AlertTriangle, CheckCircle2, Volume2, Square, Camera,
} from "lucide-react";
import { toast } from "sonner";
import api from "../lib/api";
import { useSpeech } from "../lib/useSpeech";
import { PageHeader } from "../components/ui-bits";
import CameraCapture from "../components/CameraCapture";

const gmoStyle = {
  Unlikely: "bg-chart-1/15 text-chart-1",
  Possible: "bg-accent/20 text-accent",
  Likely: "bg-destructive/15 text-destructive",
  Indeterminate: "bg-muted text-muted-foreground",
};
const gradeStyle = {
  Premium: "bg-chart-1/15 text-chart-1",
  "Grade A": "bg-chart-1/15 text-chart-1",
  "Grade B": "bg-accent/20 text-accent",
  "Grade C": "bg-destructive/15 text-destructive",
};
const riskStyle = { Low: "text-chart-1", Moderate: "text-accent", High: "text-destructive" };

function buildSpeech(r) {
  const g = r.gmo_assessment || {};
  return `CropLab analysis. This is ${r.species}, likely variety ${r.variety}, at ${r.confidence} percent confidence. ` +
    `Genetic modification likelihood: ${g.likelihood}. ${g.reasoning || ""} ` +
    `Quality grade ${r.quality_grade}. Organic likelihood ${r.organic_likelihood}. Freshness score ${r.freshness_score} out of 100, ` +
    `with an estimated shelf life of ${r.shelf_life_days} days. Contamination risk ${r.contamination_risk}.`;
}

export default function CropLab() {
  const fileRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [base64, setBase64] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const { speak, loading: ttsLoading, playing } = useSpeech("onyx");
  const [camera, setCamera] = useState(false);

  const onFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { setPreview(reader.result); setBase64(reader.result); setResult(null); };
    reader.readAsDataURL(file);
  };

  const onCapture = (dataUrl) => {
    setPreview(dataUrl); setBase64(dataUrl); setResult(null); setCamera(false);
  };

  const analyze = async () => {
    if (!base64) return;
    setLoading(true);
    try {
      const res = await api.post("/ai/crop-lab", { image_base64: base64 });
      setResult(res.data);
    } catch {
      toast.error("Analysis failed. Try another photo.");
    } finally {
      setLoading(false);
    }
  };

  const listen = async () => {
    try { await speak(buildSpeech(result)); } catch { toast.error("Voice unavailable."); }
  };

  const reset = () => { setPreview(null); setBase64(null); setResult(null); };

  return (
    <div>
      <PageHeader
        eyebrow="CropLab · Crop Intelligence"
        icon={Microscope}
        title="Lab-grade analysis from a single photo."
        subtitle="AI vision estimates GMO likelihood, variety, organic indicators, quality grade, freshness and contamination risk — for growers, packers and buyers."
      />

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Upload */}
        <div className="bg-card rounded-2xl border border-border p-8 h-fit">
          {!preview ? (
            <div>
              <div
                onClick={() => fileRef.current?.click()}
                data-testid="croplab-dropzone"
                className="border-2 border-dashed border-border rounded-2xl p-12 text-center cursor-pointer hover:border-primary hover:bg-muted/40 transition-all duration-300"
              >
                <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-5">
                  <Upload className="h-8 w-8" strokeWidth={1.5} />
                </div>
                <p className="font-medium text-lg">Upload a produce or crop photo</p>
                <p className="text-sm text-muted-foreground mt-1">Fruit, vegetable, grain or leaf · JPG or PNG</p>
              </div>
              <div className="flex items-center gap-3 my-4">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground uppercase tracking-wider">or</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <button
                onClick={() => setCamera(true)}
                data-testid="croplab-camera-btn"
                className="w-full bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center justify-center gap-2"
              >
                <Camera className="h-4 w-4" strokeWidth={1.5} /> Take a live photo
              </button>
            </div>
          ) : (
            <div>
              <div className="rounded-2xl overflow-hidden border border-border">
                <img src={preview} alt="Sample" className="w-full h-72 object-cover" />
              </div>
              <div className="flex gap-3 mt-5">
                <button
                  onClick={analyze}
                  disabled={loading}
                  data-testid="croplab-analyze-btn"
                  className="flex-1 bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Microscope className="h-4 w-4" strokeWidth={1.5} />}
                  {loading ? "Analyzing sample…" : "Run CropLab analysis"}
                </button>
                <button onClick={reset} className="rounded-full border border-border px-5 hover:bg-muted transition-colors">
                  <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          )}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" data-testid="croplab-file-input" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>

        {/* Result */}
        <div className="bg-card rounded-2xl border border-border p-8">
          {!result && !loading && (
            <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground py-12">
              <Dna className="h-10 w-10 mb-4 text-secondary" strokeWidth={1.5} />
              <p>Your crop intelligence report will appear here.</p>
            </div>
          )}
          {loading && (
            <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground py-12">
              <Loader2 className="h-10 w-10 mb-4 text-primary animate-spin" />
              <p>Running spectral &amp; morphology analysis…</p>
            </div>
          )}
          {result && (
            <div data-testid="croplab-result" className="animate-float-up space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-serif text-2xl font-semibold">{result.species}</h3>
                  <p className="text-sm text-muted-foreground">{result.variety} · {result.confidence}% confidence</p>
                </div>
                <button
                  onClick={listen}
                  data-testid="croplab-listen-btn"
                  disabled={ttsLoading}
                  className="flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm hover:bg-primary/90 transition-colors disabled:opacity-60"
                >
                  {ttsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : playing ? <Square className="h-4 w-4" /> : <Volume2 className="h-4 w-4" strokeWidth={1.5} />}
                  {ttsLoading ? "…" : playing ? "Stop" : "Listen"}
                </button>
              </div>

              {/* GMO assessment */}
              <div className="bg-muted/40 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="flex items-center gap-2 font-medium"><Dna className="h-5 w-5 text-primary" strokeWidth={1.5} /> GMO assessment</span>
                  <span className={`text-xs font-semibold rounded-full px-3 py-1 ${gmoStyle[result.gmo_assessment?.likelihood] || "bg-muted"}`}>
                    {result.gmo_assessment?.likelihood} · {result.gmo_assessment?.confidence}%
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{result.gmo_assessment?.reasoning}</p>
              </div>

              {/* grid metrics */}
              <div className="grid grid-cols-2 gap-3">
                <LabCard icon={Award} label="Quality grade" value={result.quality_grade} chip={gradeStyle[result.quality_grade]} />
                <LabCard icon={Leaf} label="Organic likelihood" value={result.organic_likelihood} />
                <LabCard icon={Apple} label="Ripeness" value={result.ripeness} />
                <LabCard icon={Clock} label="Shelf life" value={`${result.shelf_life_days} days`} />
              </div>

              {/* freshness bar */}
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-muted-foreground">Freshness score</span>
                  <span className="font-semibold">{result.freshness_score}%</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-chart-1 rounded-full transition-all duration-700" style={{ width: `${result.freshness_score}%` }} />
                </div>
              </div>

              {/* contamination + defects */}
              <div className="flex items-center gap-2 text-sm">
                <ShieldAlert className={`h-4 w-4 ${riskStyle[result.contamination_risk]}`} strokeWidth={1.5} />
                Contamination risk: <span className={`font-semibold ${riskStyle[result.contamination_risk]}`}>{result.contamination_risk}</span>
              </div>
              {result.defects?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {result.defects.map((d, i) => (
                    <span key={i} className="text-xs bg-destructive/10 text-destructive rounded-full px-3 py-1 flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> {d}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-chart-1 flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4" strokeWidth={1.5} /> No visible defects detected</p>
              )}

              {result.nutrition_highlights?.length > 0 && (
                <div>
                  <p className="text-xs uppercase tracking-wider font-bold text-accent mb-2">Nutrition highlights</p>
                  <div className="flex flex-wrap gap-2">
                    {result.nutrition_highlights.map((n, i) => (
                      <span key={i} className="text-xs bg-chart-1/15 text-chart-1 rounded-full px-3 py-1">{n}</span>
                    ))}
                  </div>
                </div>
              )}

              {result.market_value_note && (
                <p className="text-sm text-muted-foreground bg-accent/10 rounded-xl p-3">{result.market_value_note}</p>
              )}
              {result.disclaimer && (
                <p className="text-xs text-muted-foreground italic border-t border-border pt-3">{result.disclaimer}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {camera && <CameraCapture onCapture={onCapture} onClose={() => setCamera(false)} />}
    </div>
  );
}

function LabCard({ icon: Icon, label, value, chip }) {
  return (
    <div className="bg-muted/40 rounded-xl p-4">
      <p className="flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-muted-foreground mb-1">
        <Icon className="h-4 w-4 text-primary" strokeWidth={1.5} /> {label}
      </p>
      {chip ? <span className={`inline-block text-sm font-semibold rounded-full px-3 py-0.5 ${chip}`}>{value}</span> : <p className="text-sm font-medium">{value}</p>}
    </div>
  );
}
