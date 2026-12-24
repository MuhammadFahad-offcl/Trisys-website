"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";

import { cn } from "@/lib/cn";

import { iconButton } from "./styles";

const LISTEN_MS = 1600;

/** Pretends to listen, then "hears" the sample sentence. It never opens the microphone. */
export function MicButton({ sample, onText }: { sample: string; onText: (text: string) => void }) {
  const [listening, setListening] = useState(false);
  const deliver = useEffectEvent(() => {
    setListening(false);
    onText(sample);
  });

  useEffect(() => {
    if (!listening) return;
    const timer = setTimeout(() => deliver(), LISTEN_MS);
    return () => clearTimeout(timer);
  }, [listening]);

  return (
    <>
      <button
        type="button"
        aria-label={listening ? "Stop listening" : "Speak instead of typing (demo)"}
        onClick={() => setListening((value) => !value)}
        className={cn(iconButton(listening ? "primary" : "quiet"), listening && "learn-listening")}
      >
        {listening ? (
          <Square aria-hidden="true" size={16} fill="currentColor" />
        ) : (
          <Mic aria-hidden="true" size={21} />
        )}
      </button>
      <span role="status" className="sr-only">
        {listening ? "Listening" : ""}
      </span>
    </>
  );
}
