import { useEffect, useRef, useState } from "react";
import { Camera, X, SwitchCamera, Loader2, CameraOff } from "lucide-react";

/**
 * Live camera capture modal. Calls onCapture(dataUrl) with a JPEG data URL.
 * Falls back gracefully with an error message if the camera is unavailable.
 */
export default function CameraCapture({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [facing, setFacing] = useState("environment"); // back camera by default
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(true);

  const stop = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const start = async (mode) => {
    setStarting(true);
    setError("");
    stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (e) {
      setError(
        e?.name === "NotAllowedError"
          ? "Camera permission denied. Allow camera access in your browser, then try again."
          : "No camera available on this device. You can upload a photo instead."
      );
    } finally {
      setStarting(false);
    }
  };

  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Live camera isn't supported on this browser. Please upload a photo instead.");
      setStarting(false);
      return;
    }
    start(facing);
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchCamera = () => {
    const next = facing === "environment" ? "user" : "environment";
    setFacing(next);
    start(next);
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    stop();
    onCapture(dataUrl);
  };

  const close = () => {
    stop();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" data-testid="camera-modal">
      <div className="bg-card w-full max-w-lg rounded-3xl overflow-hidden animate-float-up">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-primary" strokeWidth={1.5} />
            <h3 className="font-serif text-lg font-semibold">Take a live photo</h3>
          </div>
          <button onClick={close} data-testid="camera-close-btn" className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative bg-black aspect-[4/3] flex items-center justify-center">
          {error ? (
            <div className="text-center px-8 text-white/80">
              <CameraOff className="h-10 w-10 mx-auto mb-3 text-white/50" strokeWidth={1.5} />
              <p className="text-sm leading-relaxed">{error}</p>
            </div>
          ) : (
            <>
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" data-testid="camera-video" />
              {starting && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <Loader2 className="h-8 w-8 text-white animate-spin" />
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-center gap-4 px-5 py-5">
          {!error && (
            <button
              onClick={switchCamera}
              data-testid="camera-switch-btn"
              className="h-12 w-12 rounded-full border border-border flex items-center justify-center hover:bg-muted transition-colors"
              title="Switch camera"
            >
              <SwitchCamera className="h-5 w-5" strokeWidth={1.5} />
            </button>
          )}
          {!error ? (
            <button
              onClick={capture}
              disabled={starting}
              data-testid="camera-capture-btn"
              className="h-16 w-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-all duration-300 ring-4 ring-primary/20 disabled:opacity-60"
            >
              <Camera className="h-6 w-6" strokeWidth={1.5} />
            </button>
          ) : (
            <button onClick={close} className="rounded-full bg-primary text-primary-foreground px-6 py-3 font-medium">
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
