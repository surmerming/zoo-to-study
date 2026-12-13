import { useCallback, useEffect, useRef, useState } from "react";

// Pre-recorded clips ship with the app, so timbre and loudness stay the same on
// every device instead of depending on the browser's own speech voices.
const clips = import.meta.glob("./audio/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
const intros = import.meta.glob("./audio/info/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const REPEATS = 3;
const GAP = 380;

export function useSpeech() {
  const [notice, setNotice] = useState(false);
  // Holds the clip being played ("<key>" for a name, "<key>:intro") so the
  // interface can show which button is currently active.
  const [speaking, setSpeaking] = useState<string | null>(null);
  const sequence = useRef(0);
  const toast = useRef<number | undefined>(undefined);
  const repeatTimer = useRef<number | undefined>(undefined);
  const player = useRef<HTMLAudioElement | null>(null);

  const stop = useCallback(() => {
    sequence.current++;
    clearTimeout(repeatTimer.current);
    clearTimeout(toast.current);
    player.current?.pause();
    window.speechSynthesis?.cancel();
    setSpeaking(null);
  }, []);

  useEffect(() => stop, [stop]);

  // `intro` plays the long spoken introduction once instead of repeating the
  // exhibit name three times.
  const speak = useCallback(
    (key: string, text: string, lang: 0 | 1, intro = false) => {
      stop();
      setNotice(false);
      setSpeaking(intro ? `${key}:intro` : key);
      const id = sequence.current;
      const repeats = intro ? 1 : REPEATS;

      function error() {
        if (id !== sequence.current) return;
        setSpeaking(null);
        setNotice(true);
        toast.current = window.setTimeout(() => setNotice(false), 3500);
      }

      // The device voice stays as the safety net for a missing or broken clip.
      function fallback() {
        if (id !== sequence.current) return;
        if (!window.speechSynthesis) return error();
        let n = 1;
        function play() {
          if (id !== sequence.current) return;
          const u = new SpeechSynthesisUtterance(text);
          u.lang = lang ? "zh-CN" : "en-US";
          u.rate = 0.85;
          u.onerror = error;
          u.onend = () => {
            if (id !== sequence.current) return;
            if (n < repeats) repeatTimer.current = window.setTimeout(play, GAP);
            else setSpeaking(null);
            n++;
          };
          speechSynthesis.speak(u);
        }
        play();
      }

      const url = intro
        ? intros[`./audio/info/${key}-${lang ? "zh" : "en"}-info.mp3`]
        : clips[`./audio/${key}-${lang ? "zh" : "en"}.mp3`];
      if (!url) return fallback();

      const el = player.current ?? (player.current = new Audio());
      let n = 1;
      function play() {
        if (id !== sequence.current) return;
        el.currentTime = 0;
        el.play().catch(fallback);
      }
      el.onended = () => {
        if (id !== sequence.current) return;
        if (n < repeats) repeatTimer.current = window.setTimeout(play, GAP);
        else setSpeaking(null);
        n++;
      };
      el.onerror = error;
      el.src = url;
      play();
    },
    [stop],
  );

  return { notice, speak, speaking, stop };
}