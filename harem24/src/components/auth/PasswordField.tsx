"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, ShieldAlert } from "lucide-react";
import { checkPassword, pwnedCount, SCORE_LABEL } from "@/lib/auth/password";
import { cn } from "@/lib/utils";

/** Passwortfeld mit Stärke-Anzeige und Leak-Prüfung (nur bei neuen Passwörtern) */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  isNew = false,
  ctx,
  onPwned,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  isNew?: boolean;
  ctx?: { email?: string; username?: string };
  onPwned?: (n: number) => void;
}) {
  const [show, setShow] = useState(false);
  const [pwned, setPwned] = useState<number | null>(null);
  const check = isNew && value ? checkPassword(value, ctx) : null;

  useEffect(() => {
    if (!isNew || !check?.ok) return setPwned(null);
    const t = setTimeout(async () => {
      const n = await pwnedCount(value);
      setPwned(n);
      if (n) onPwned?.(n);
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, isNew, check?.ok]);

  const score = pwned ? 0 : (check?.score ?? 0);
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          className="input pr-10"
          required
          maxLength={128}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={isNew ? "new-password" : "current-password"}
          spellCheck={false}
          aria-describedby={isNew ? `${id}-hint` : undefined}
        />
        <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" onClick={() => setShow(!show)} aria-label={show ? "Passwort verbergen" : "Passwort anzeigen"}>
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {isNew && (
        <div id={`${id}-hint`} className="mt-1.5 space-y-1" aria-live="polite">
          {value && (
            <div className="flex items-center gap-2">
              <div className="flex flex-1 gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={cn("h-1 flex-1 rounded-full", i < score ? (score <= 1 ? "bg-red-500" : score === 2 ? "bg-amber-400" : "bg-online") : "bg-line")} />
                ))}
              </div>
              <span className="text-[11px] text-muted">{SCORE_LABEL[score]}</span>
            </div>
          )}
          {check && !check.ok && <p className="text-xs text-muted">Noch nötig: {check.problems.join(" · ")}</p>}
          {!!pwned && (
            <p className="flex items-start gap-1.5 text-xs font-semibold text-red-600">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Dieses Passwort taucht {pwned.toLocaleString("de-DE")}× in bekannten Datenlecks auf. Bitte wähle ein anderes.
            </p>
          )}
          {!value && <p className="text-xs text-muted">Mindestens 10 Zeichen. Tipp: ein Satz aus mehreren Wörtern ist sicher und leicht zu merken.</p>}
        </div>
      )}
    </div>
  );
}
