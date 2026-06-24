import { useState, useRef } from "react";
import { Stethoscope, Loader2, Upload, Sparkles, ShieldCheck, AlertTriangle, ListChecks, ShoppingBag, Volume2, Square, UserRound, Camera } from "lucide-react";
import { toast } from "sonner";
import api from "../lib/api";
import { useSpeech } from "../lib/useSpeech";
import { PageHeader, HealthBadge } from "../components/ui-bits";
import CameraCapture from "../components/CameraCapture";

function buildSpeech(r) {
  const parts = [`Hello, I'm Doctor Sage, your AI plant pathologist.`];
  parts.push(`My diagnosis is ${r.diagnosis}.`);
  if (r.severity) parts.push(`The severity is ${r.severity}.`);
  if (r.likely_causes?.length) parts.push(`The likely causes are ${r.likely_causes.join(", ")}.`);
  if (r.fix_plan?.length) {
    parts.push(`Here is your treatment plan.`);
    r.fix_plan.forEach((s, i) => parts.push(`Step ${i + 1}: ${s}`));
  }
  if (r.prevention?.length) parts.push(`To prevent this in future: ${r.prevention.join(". ")}.`);
  parts.push(`Follow this plan and your plant should recover well. Take care.`);
  return parts.join(" ");
}

export default function Doctor() {
  const fileRef = useRef(null);
  const [symptoms, setSymptoms] = useState("");
  const [plantName, setPlantName] = useState("");
  const [preview, setPreview] = useState(null);
  const [base64, setBase64] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const { speak, loading: ttsLoading, playing } = useSpeech("sage");
  const [camera, setCamera] = useState(false);

  const listen = async () => {
    try {
      await speak(buildSpeech(result));
    } catch {
      toast.error("Couldn't generate the voice. Please try again.");
    }
  };

  const onFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPreview(reader.result);
      setBase64(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const onCapture = (dataUrl) => {
    setPreview(dataUrl);
    setBase64(dataUrl);
    setCamera(false);
  };

  const diagnose = async () => {
    if (!symptoms.trim() && !base64) {
      toast.error("Describe the symptoms or upload a photo.");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await api.post("/ai/doctor", { symptoms, plant_name: plantName, image_base64: base64 });
      setResult(res.data);
    } catch {
      toast.error("Diagnosis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="AI Plant Doctor"
        icon={Stethoscope}
        title="Tell us what's wrong. We'll prescribe a fix."
        subtitle="Yellow leaves, pests, disease, over or underwatering — describe the symptoms or upload a photo for a clear, step-by-step recovery plan."
      />

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-card rounded-2xl border border-border p-8 space-y-5">
          <div>
            <label className="text-sm font-medium">Plant (optional)</label>
            <input
              data-testid="doctor-plant-input"
              value={plantName}
              onChange={(e) => setPlantName(e.target.value)}
              placeholder="e.g. Tomato"
              className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Describe the symptoms</label>
            <textarea
              data-testid="doctor-symptoms-input"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              rows={5}
              placeholder="e.g. Lower leaves turning yellow with brown spots, soil stays wet for days…"
              className="mt-1.5 w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
            />
          </div>

          <div
            onClick={() => fileRef.current?.click()}
            data-testid="doctor-upload"
            className="border-2 border-dashed border-border rounded-xl p-5 text-center cursor-pointer hover:border-primary hover:bg-muted/40 transition-all"
          >
            {preview ? (
              <img src={preview} alt="Symptom" className="h-32 mx-auto rounded-lg object-cover" />
            ) : (
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground py-2">
                <Upload className="h-4 w-4" strokeWidth={1.5} /> Add a photo (optional)
              </div>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <button
            type="button"
            onClick={() => setCamera(true)}
            data-testid="doctor-camera-btn"
            className="w-full -mt-2 rounded-full border border-primary/30 bg-primary/5 text-primary py-2.5 text-sm font-medium hover:bg-primary/10 transition-colors flex items-center justify-center gap-2"
          >
            <Camera className="h-4 w-4" strokeWidth={1.5} /> Take a live photo
          </button>

          <button
            onClick={diagnose}
            disabled={loading}
            data-testid="doctor-diagnose-btn"
            className="w-full bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" strokeWidth={1.5} />}
            {loading ? "Diagnosing…" : "Diagnose my plant"}
          </button>
        </div>

        <div className="bg-card rounded-2xl border border-border p-8">
          {!result && !loading && (
            <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground py-12">
              <Stethoscope className="h-10 w-10 mb-4 text-secondary" strokeWidth={1.5} />
              <p>Your diagnosis and recovery plan will appear here.</p>
            </div>
          )}
          {loading && (
            <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground py-12">
              <Loader2 className="h-10 w-10 mb-4 text-primary animate-spin" />
              <p>Examining symptoms…</p>
            </div>
          )}
          {result && (
            <div data-testid="doctor-result" className="animate-float-up space-y-5">
              <div className="flex items-center justify-between gap-3 bg-primary/5 rounded-2xl p-4">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <UserRound className="h-6 w-6" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="font-serif text-lg font-semibold leading-none">Dr. Sage</p>
                    <p className="text-xs text-muted-foreground">AI Plant Pathologist</p>
                  </div>
                </div>
                <button
                  onClick={listen}
                  data-testid="doctor-listen-btn"
                  disabled={ttsLoading}
                  className="flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm hover:bg-primary/90 transition-colors disabled:opacity-60"
                >
                  {ttsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : playing ? <Square className="h-4 w-4" strokeWidth={1.5} /> : <Volume2 className="h-4 w-4" strokeWidth={1.5} />}
                  {ttsLoading ? "Preparing…" : playing ? "Stop" : "Listen"}
                </button>
              </div>

              <div className="flex items-start justify-between gap-3">
                <h3 className="font-serif text-2xl font-semibold">{result.diagnosis}</h3>
                <HealthBadge status={result.severity} />
              </div>

              {result.likely_causes?.length > 0 && (
                <div>
                  <p className="flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-accent mb-2">
                    <AlertTriangle className="h-4 w-4" strokeWidth={1.5} /> Likely causes
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.likely_causes.map((c, i) => (
                      <span key={i} className="text-xs bg-muted rounded-full px-3 py-1">{c}</span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-accent mb-2">
                  <ListChecks className="h-4 w-4" strokeWidth={1.5} /> Fix plan
                </p>
                <ol className="space-y-2">
                  {(result.fix_plan || []).map((s, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span className="h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
              </div>

              {result.prevention?.length > 0 && (
                <div className="bg-chart-1/10 rounded-xl p-4">
                  <p className="flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-chart-1 mb-2">
                    <ShieldCheck className="h-4 w-4" strokeWidth={1.5} /> Prevention
                  </p>
                  <ul className="space-y-1.5 text-sm text-foreground/80">
                    {result.prevention.map((p, i) => <li key={i}>• {p}</li>)}
                  </ul>
                </div>
              )}

              {result.recommended_products?.length > 0 && (
                <div>
                  <p className="flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-accent mb-2">
                    <ShoppingBag className="h-4 w-4" strokeWidth={1.5} /> Recommended products
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.recommended_products.map((p, i) => (
                      <span key={i} className="text-xs bg-accent/15 text-accent rounded-full px-3 py-1">{p}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {camera && <CameraCapture onCapture={onCapture} onClose={() => setCamera(false)} />}
    </div>
  );
}
