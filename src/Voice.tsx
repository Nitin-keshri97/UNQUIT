import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
interface Speech {
  lang: string;
  interimResults: boolean;
  onresult: (e: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>;
  }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type Factory = new () => Speech;
export function Voice({
  value,
  edit,
  listening,
}: {
  value: string;
  edit: (s: string) => void;
  listening: (b: boolean) => void;
}) {
  const w = window as Window & {
    SpeechRecognition?: Factory;
    webkitSpeechRecognition?: Factory;
  };
  const Engine = w.SpeechRecognition || w.webkitSpeechRecognition;
  const mic = useRef<Speech | null>(null),
    [active, set] = useState(false),
    [lang, choose] = useState("en-IN"),
    [error, warn] = useState("");
  const before = useRef("");
  useEffect(
    () => () => {
      const current = mic.current;
      mic.current = null;
      current?.abort();
    },
    [],
  );
  function end() {
    mic.current = null;
    set(false);
    listening(false);
  }
  function start() {
    if (!Engine) {
      warn("Voice unavailable in this browser. You can still type.");
      return;
    }
    const input = new Engine();
    mic.current = input;
    before.current = value;
    input.lang = lang;
    input.interimResults = true;
    input.onresult = (e) => {
      if (mic.current === input)
        edit(
          (
            value +
            " " +
            Array.from(e.results, (r) => r[0].transcript).join(" ")
          )
            .trim()
            .slice(0, 800),
        );
    };
    input.onerror = (e) => {
      if (mic.current !== input) return;
      warn(
        e.error === "not-allowed"
          ? "Microphone access denied. Type or allow access in your browser."
          : "Couldn’t transcribe. Try again or type.",
      );
      end();
    };
    input.onend = () => {
      if (mic.current === input) end();
    };
    try {
      warn("");
      set(true);
      listening(true);
      input.start();
    } catch {
      warn("Voice unavailable. Please type.");
      end();
    }
  }
  return (
    <>
      <div className="row">
        {active ? (
          <>
            <b className="lime" role="status">
              Listening…
            </b>
            <button onClick={() => mic.current?.stop()}>
              <Square size={14} /> Stop
            </button>
            <button
              onClick={() => {
                const input = mic.current;
                end();
                input?.abort();
                edit(before.current);
              }}
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button onClick={start}>
              <Mic className="lime" size={19} />
              Dictate
            </button>
            <select
              aria-label="Speech language"
              value={lang}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="en-IN">English</option>
              <option value="hi-IN">हिन्दी</option>
            </select>
          </>
        )}
      </div>
      <small role="status">
        {error ||
          (!Engine
            ? "Voice unavailable here. Use text."
            : "Your browser may process speech online. Review before sending.")}
      </small>
    </>
  );
}
