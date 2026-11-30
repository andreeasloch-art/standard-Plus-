"use client";

import { useEffect, useState } from "react";

const cache = new Map<string, Promise<{ available: boolean; text?: string; source?: string }>>();

function translate(text: string, target: string) {
  const k = `${target}::${text}`;
  if (!cache.has(k)) {
    cache.set(
      k,
      fetch("/api/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, target }) })
        .then((r) => r.json())
        .catch(() => ({ available: false })),
    );
  }
  return cache.get(k)!;
}

/** Übersetzt Text in die Oberflächensprache, wenn aktiviert. */
export function useTranslated(text: string | undefined, enabled: boolean, target: string) {
  const [result, setResult] = useState<{ available: boolean; text?: string; source?: string } | null>(null);
  useEffect(() => {
    if (!enabled || !text) return;
    let alive = true;
    translate(text, target).then((r) => alive && setResult(r));
    return () => {
      alive = false;
    };
  }, [text, enabled, target]);
  return enabled ? result : null;
}
