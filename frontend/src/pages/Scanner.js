import { useState, useRef } from "react";
import { Upload, ScanLine, Loader2, Sparkles, Plus, RotateCcw, CheckCircle2, Camera } from "lucide-react";
import { toast } from "sonner";
import api from "../lib/api";
import { PageHeader, HealthBadge } from "../components/ui-bits";
import CameraCapture from "../components/CameraCapture";

export default function Scanner() {
  const fileRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [base64, setBase64] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [camera, setCamera] = useState(false);

  const onFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPreview(reader.result);
      setBase64(reader.result);
      setResult(null);
    };
    reader.readAsDataURL(file);
  };

  const onCapture = (dataUrl) => {
    setPreview(dataUrl);
    setBase64(dataUrl);
    setResult(null);
    setCamera(false);
  };

  const scan = async () => {
    if (!base64) return;
    setLoading(true);
    try {
      const res = await api.post("/ai/scan", { image_base64: base64 });
      setResult(res.data);
    } catch (e) {
      toast.error("Scan failed. Please try another photo.");
    } finally {
      setLoading(false);
    }
  };

  const addToGarden = async () => {
    try {
      await api.post("/garden", {
        name: result.plant_name,
        species: result.scientific_name,
        emoji: "🌿",
        health_score: result.health_status === "Healthy" ? 92 : result.health_status === "Critical" ? 45 : 70,
        notes: result.issue_detected !== "None" ? `Issue at scan: ${result.issue_detected}` : "",
      });
      toast.success(`${result.plant_name} added to My Garden`);
    } catch {
      toast.error("Couldn't add to garden.");
    }
  };

  const reset = () => {
    setPreview(null);
    setBase64(null);
    setResult(null);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Plant Scanner"
        icon={ScanLine}
        title="Snap it. Know it. Grow it."
        subtitle="Upload a photo and GreenGuide will identify your plant, assess its health, and tell you exactly what to do next."
      />

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Upload */}
        <div className="bg-card rounded-2xl border border-border p-8">
          {!preview ? (
            <div>
              <div
                onClick={() => fileRef.current?.click()}
                data-testid="scanner-dropzone"
                className="border-2 border-dashed border-border rounded-2xl p-12 text-center cursor-pointer hover:border-primary hover:bg-muted/40 transition-all duration-300"
              >
                <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-5">
                  <Upload className="h-8 w-8" strokeWidth={1.5} />
                </div>
                <p className="font-medium text-lg">Upload a plant photo</p>
                <p className="text-sm text-muted-foreground mt-1">Clear, well-lit photos work best · JPG or PNG</p>
              </div>
              <div className="flex items-center gap-3 my-4">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground uppercase tracking-wider">or</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <button
                onClick={() => setCamera(true)}
                data-testid="scanner-camera-btn"
                className="w-full bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center justify-center gap-2"
              >
                <Camera className="h-4 w-4" strokeWidth={1.5} /> Take a live photo
              </button>
            </div>
          ) : (
            <div>
              <div className="rounded-2xl overflow-hidden border border-border">
                <img src={preview} alt="Plant preview" className="w-full h-72 object-cover" />
              </div>
              <div className="flex gap-3 mt-5">
                <button
                  onClick={scan}
                  disabled={loading}
                  data-testid="scanner-analyze-btn"
                  className="flex-1 bg-primary text-primary-foreground rounded-full py-3 font-medium hover:bg-primary/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" strokeWidth={1.5} />}
                  {loading ? "Analyzing…" : "Analyze plant"}
                </button>
                <button onClick={reset} data-testid="scanner-reset-btn" className="rounded-full border border-border px-5 hover:bg-muted transition-colors">
                  <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            data-testid="scanner-file-input"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </div>

        {/* Result */}
        <div className="bg-card rounded-2xl border border-border p-8">
          {!result && !loading && (
            <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground py-12">
              <ScanLine className="h-10 w-10 mb-4 text-secondary" strokeWidth={1.5} />
              <p>Your AI plant report will appear here.</p>
            </div>
          )}
          {loading && (
            <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground py-12">
              <Loader2 className="h-10 w-10 mb-4 text-primary animate-spin" />
              <p>Reading the leaves…</p>
            </div>
          )}
          {result && (
            <div data-testid="scanner-result" className="animate-float-up">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-serif text-3xl font-semibold">{result.plant_name}</h3>
                  <p className="text-sm italic text-muted-foreground">{result.scientific_name}</p>
                </div>
                <HealthBadge status={result.health_status} />
              </div>

              <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <Sparkles className="h-4 w-4 text-accent" strokeWidth={1.5} />
                {result.confidence}% confidence
              </div>

              <div className="mt-5 bg-muted/50 rounded-xl p-4">
                <p className="text-xs uppercase tracking-wider font-bold text-accent mb-1">Issue detected</p>
                <p className="text-sm">{result.issue_detected}</p>
              </div>

              <p className="mt-4 text-sm text-muted-foreground leading-relaxed">{result.care_summary}</p>

              <div className="mt-5">
                <p className="text-xs uppercase tracking-wider font-bold text-accent mb-3">Next steps</p>
                <ul className="space-y-2">
                  {(result.next_steps || []).map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" strokeWidth={1.5} />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={addToGarden}
                data-testid="scanner-add-garden-btn"
                className="mt-6 w-full border border-primary text-primary rounded-full py-3 font-medium hover:bg-primary hover:text-primary-foreground transition-all duration-300 flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" strokeWidth={1.5} /> Add to My Garden
              </button>
            </div>
          )}
        </div>
      </div>

      {camera && <CameraCapture onCapture={onCapture} onClose={() => setCamera(false)} />}
    </div>
  );
}
