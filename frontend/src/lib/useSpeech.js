import { useRef, useState, useCallback, useEffect } from "react";
import api from "../lib/api";

// Plays AI-generated speech for a piece of text via the backend OpenAI TTS endpoint.
export function useSpeech(voice = "sage") {
  const audioRef = useRef(null);
  const cacheKey = useRef(null);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlaying(false);
  }, []);

  const speak = useCallback(
    async (text) => {
      if (playing) {
        stop();
        return;
      }
      // reuse cached audio for the same text
      if (audioRef.current && cacheKey.current === text) {
        audioRef.current.play();
        setPlaying(true);
        return;
      }
      setLoading(true);
      try {
        const res = await api.post("/ai/tts", { text, voice });
        const src = `data:${res.data.mime || "audio/mpeg"};base64,${res.data.audio_base64}`;
        const audio = new Audio(src);
        audioRef.current = audio;
        cacheKey.current = text;
        audio.onended = () => setPlaying(false);
        audio.onpause = () => setPlaying(false);
        await audio.play();
        setPlaying(true);
      } catch (e) {
        // surface failure to caller via throw
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [playing, stop, voice]
  );

  return { speak, stop, loading, playing };
}
