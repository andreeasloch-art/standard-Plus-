"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Check, CircleAlert, FileCheck2, IdCard, LifeBuoy, ShieldCheck, Upload, Video } from "lucide-react";
import { OFFER_LABELS } from "@/lib/config";
import { useStore } from "@/lib/store";
import type { OfferType } from "@/lib/types";
import { cn } from "@/lib/utils";

type Activity = OfferType | "cam" | "content";
const ACTIVITY_LABELS: Record<Activity, string> = {
  ...OFFER_LABELS,
  cam: "Live-Cam & Chat",
  content: "Content / Abo / Shop",
};
/** ProstSchG-Anmeldepflicht bei sexuellen Dienstleistungen mit Körperkontakt */
const NEEDS_PROSTSCHG: Activity[] = ["erotik", "travel"];

const GESTURES = ["Halte zwei Finger hoch und lächle", "Berühre dein linkes Ohr", "Drehe den Kopf langsam nach rechts", "Zeige den Daumen nach oben"];

const CONSENTS = [
  { id: "voluntary", text: "Ich biete meine Dienste freiwillig und selbstbestimmt an. Niemand zwingt mich oder kontrolliert meinen Account oder meine Einnahmen." },
  { id: "own_account", text: "Ich bin die einzige Person, die diesen Account nutzt. Zugangsdaten gebe ich nicht weiter." },
  { id: "coperformer", text: "Jede weitere Person in meinen Inhalten wird vorab selbst verifiziert und gibt eine eigene Einverständniserklärung ab." },
  { id: "rules", text: "Ich halte die Community-Richtlinien ein (keine Minderjährigen, keine Gewalt ohne Einvernehmen, keine Inhalte Dritter ohne Zustimmung)." },
  { id: "data", text: "Ich willige in die Verarbeitung meiner Ausweis- und Biometriedaten zur Identitätsprüfung ein (Art. 9 Abs. 2 lit. a DSGVO). Löschung nach gesetzlicher Frist." },
];

export default function VerificationPage() {
  const user = useStore((s) => s.user);
  const submissions = useStore((s) => s.submissions);
  const submitVerification = useStore((s) => s.submitVerification);
  const updateUser = useStore((s) => s.updateUser);

  const [step, setStep] = useState(0);
  const [activities, setActivities] = useState<Activity[]>(["erotik", "cam"]);
  const [idFront, setIdFront] = useState<string>();
  const [idBack, setIdBack] = useState<string>();
  const [selfie, setSelfie] = useState<string>();
  const [prost, setProst] = useState<string>();
  const [prostNo, setProstNo] = useState("");
  const [prostUntil, setProstUntil] = useState("");
  const [emergency, setEmergency] = useState({ name: "", phone: "" });
  const [consents, setConsents] = useState<string[]>([]);
  const [error, setError] = useState("");

  const needsProst = activities.some((a) => NEEDS_PROSTSCHG.includes(a));
  const steps = useMemo(
    () => [
      { key: "art", label: "Tätigkeit", icon: FileCheck2 },
      { key: "id", label: "Ausweis", icon: IdCard },
      { key: "selfie", label: "Selfie-Video", icon: Video },
      ...(needsProst ? [{ key: "prost", label: "ProstSchG", icon: FileCheck2 }] : []),
      { key: "consent", label: "Sicherheit", icon: ShieldCheck },
      { key: "review", label: "Absenden", icon: Check },
    ],
    [needsProst],
  );

  if (!user) {
    return (
      <div className="card mx-auto mt-6 max-w-md p-6 text-center">
        <p>Bitte zuerst registrieren oder anmelden.</p>
        <Link href="/registrieren?rolle=anbieter" className="btn btn-primary mt-4">Als Anbieter:in registrieren</Link>
      </div>
    );
  }

  const mine = submissions.find((s) => s.userId === user.id);
  if (mine && (mine.state === "pending" || mine.state === "approved")) {
    return (
      <div className="card mx-auto mt-6 max-w-lg p-8 text-center">
        {mine.state === "pending" ? (
          <>
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gold/15"><ShieldCheck className="h-8 w-8 text-gold" /></div>
            <h1 className="mt-4 font-serif text-3xl">In Prüfung</h1>
            <p className="mt-2 text-muted">Unser Verifizierungsteam prüft deine Unterlagen – in der Regel innerhalb von 24 Stunden. Du wirst benachrichtigt.</p>
            <p className="mt-4 text-xs text-muted">Eingereicht am {new Date(mine.submittedAt).toLocaleString("de-DE")}</p>
            <Link href="/admin/verifizierung" className="btn btn-ghost mt-6">Demo: Admin-Warteschlange öffnen</Link>
          </>
        ) : (
          <>
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-sky-400/15"><Check className="h-8 w-8 text-sky-300" /></div>
            <h1 className="mt-4 font-serif text-3xl">Verifiziert ✓</h1>
            <p className="mt-2 text-muted">Dein Profil trägt jetzt das Verifiziert-Häkchen. Profil-Editor, Live-Gehen und Shop folgen in den nächsten Ausbaustufen.</p>
          </>
        )}
      </div>
    );
  }

  const cur = steps[step].key;
  const next = () => {
    setError("");
    if (cur === "art" && activities.length === 0) return setError("Bitte mindestens eine Tätigkeit wählen.");
    if (cur === "id" && (!idFront || !idBack)) return setError("Bitte Vorder- und Rückseite hochladen.");
    if (cur === "selfie" && !selfie) return setError("Bitte Selfie-Video aufnehmen oder hochladen.");
    if (cur === "prost") {
      if (!prost || !prostNo) return setError("Bitte Anmeldebescheinigung und Nummer angeben.");
      if (!prostUntil || new Date(prostUntil) < new Date()) return setError("Die Bescheinigung muss gültig sein.");
    }
    if (cur === "consent") {
      if (consents.length < CONSENTS.length) return setError("Bitte alle Erklärungen bestätigen.");
      if (!emergency.name || !emergency.phone) return setError("Bitte einen Notfallkontakt angeben.");
    }
    setStep((s) => Math.min(s + 1, steps.length - 1));
  };

  const submit = () => {
    submitVerification({
      offers: activities.filter((a): a is OfferType => a in OFFER_LABELS),
      idFront,
      idBack,
      selfieVideo: selfie,
      prostSchG: needsProst ? prost : undefined,
      prostSchGNumber: needsProst ? prostNo : undefined,
      prostSchGValidUntil: needsProst ? prostUntil : undefined,
      emergencyContact: emergency,
      consents,
    });
    if (!user.roles.includes("anbieter")) updateUser({ roles: [...user.roles, "anbieter"] });
  };

  return (
    <div className="mx-auto max-w-3xl py-4">
      <h1 className="font-serif text-3xl sm:text-4xl">Verifizierung</h1>
      <p className="mt-1 text-muted">Pflicht für alle Anbieter:innen. Deine Dokumente werden verschlüsselt gespeichert und nur vom Prüfteam gesehen – nie öffentlich.</p>

      <ol className="mt-6 flex gap-1 overflow-x-auto scrollbar-none">
        {steps.map((s, i) => (
          <li key={s.key} className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold", i === step ? "bg-magenta text-white" : i < step ? "bg-emerald-500/15 text-emerald-300" : "bg-white/5 text-muted")}>
            {i < step ? <Check className="h-3.5 w-3.5" /> : <s.icon className="h-3.5 w-3.5" />} {s.label}
          </li>
        ))}
      </ol>

      <div className="card mt-4 p-5 sm:p-6">
        {cur === "art" && (
          <div>
            <h2 className="font-serif text-xl">Was möchtest du anbieten?</h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {(Object.keys(ACTIVITY_LABELS) as Activity[]).map((a) => (
                <label key={a} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm", activities.includes(a) ? "border-magenta bg-magenta/10" : "border-line")}>
                  <input type="checkbox" className="accent-magenta" checked={activities.includes(a)} onChange={() => setActivities((c) => (c.includes(a) ? c.filter((x) => x !== a) : [...c, a]))} />
                  {ACTIVITY_LABELS[a]}
                  {NEEDS_PROSTSCHG.includes(a) && <span className="ml-auto text-[10px] text-gold">ProstSchG</span>}
                </label>
              ))}
            </div>
            {needsProst && (
              <p className="mt-4 rounded-lg bg-gold/10 p-3 text-xs text-gold">
                Für sexuelle Dienstleistungen ist eine gültige Anmeldebescheinigung nach § 3 ProstSchG (oder Aliasbescheinigung) erforderlich.
              </p>
            )}
          </div>
        )}

        {cur === "id" && (
          <div>
            <h2 className="font-serif text-xl">Ausweisdokument</h2>
            <p className="mt-1 text-sm text-muted">Personalausweis, Reisepass oder Aufenthaltstitel. Alle Ecken sichtbar, keine Spiegelung.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <FileDrop label="Vorderseite" accept="image/*" value={idFront} onChange={setIdFront} />
              <FileDrop label="Rückseite" accept="image/*" value={idBack} onChange={setIdBack} />
            </div>
          </div>
        )}

        {cur === "selfie" && <SelfieRecorder value={selfie} onChange={setSelfie} />}

        {cur === "prost" && (
          <div>
            <h2 className="font-serif text-xl">Anmeldebescheinigung (ProstSchG)</h2>
            <p className="mt-1 text-sm text-muted">Die Bescheinigung wird gegen Name/Alias und Gültigkeit geprüft. Abgelaufene Bescheinigungen pausieren dein Escort-Angebot automatisch.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <FileDrop label="Bescheinigung (Foto/PDF)" accept="image/*,application/pdf" value={prost} onChange={setProst} />
              <div className="space-y-3">
                <div>
                  <label className="label" htmlFor="pn">Bescheinigungs-Nr.</label>
                  <input id="pn" className="input" value={prostNo} onChange={(e) => setProstNo(e.target.value)} />
                </div>
                <div>
                  <label className="label" htmlFor="pu">Gültig bis</label>
                  <input id="pu" type="date" className="input" value={prostUntil} onChange={(e) => setProstUntil(e.target.value)} />
                </div>
              </div>
            </div>
          </div>
        )}

        {cur === "consent" && (
          <div className="space-y-4">
            <h2 className="font-serif text-xl">Sicherheit & Einverständnis</h2>
            <div className="space-y-2">
              {CONSENTS.map((c) => (
                <label key={c.id} className="flex items-start gap-3 rounded-xl border border-line p-3 text-sm">
                  <input type="checkbox" className="mt-0.5 accent-magenta" checked={consents.includes(c.id)} onChange={() => setConsents((cur) => (cur.includes(c.id) ? cur.filter((x) => x !== c.id) : [...cur, c.id]))} />
                  {c.text}
                </label>
              ))}
            </div>
            <div>
              <span className="label">Notfallkontakt (nur für dich & im Notfall für unser Safety-Team)</span>
              <div className="grid gap-2 sm:grid-cols-2">
                <input className="input" placeholder="Name" value={emergency.name} onChange={(e) => setEmergency({ ...emergency, name: e.target.value })} />
                <input className="input" placeholder="Telefon" type="tel" value={emergency.phone} onChange={(e) => setEmergency({ ...emergency, phone: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-3 rounded-xl bg-violet/10 p-4 text-sm">
              <LifeBuoy className="h-5 w-5 shrink-0 text-violet-300" />
              <div>
                <p className="font-semibold">Du bist nicht allein.</p>
                <p className="mt-1 text-muted">
                  Wenn dich jemand unter Druck setzt: Hilfetelefon 116 016 (24/7, anonym, mehrsprachig) · Polizei 110 · Fachberatungsstellen über{" "}
                  <a className="underline" href="https://www.kok-gegen-menschenhandel.de" target="_blank" rel="noreferrer">KOK e.V.</a>. Im Profil gibt es jederzeit einen stillen Notfall-Button.
                </p>
              </div>
            </div>
          </div>
        )}

        {cur === "review" && (
          <div>
            <h2 className="font-serif text-xl">Alles bereit</h2>
            <ul className="mt-4 space-y-2 text-sm">
              <li>✓ Tätigkeiten: {activities.map((a) => ACTIVITY_LABELS[a]).join(", ")}</li>
              <li>✓ Ausweis Vorder- & Rückseite</li>
              <li>✓ Selfie-Video mit Liveness-Geste</li>
              {needsProst && <li>✓ ProstSchG-Bescheinigung Nr. {prostNo}, gültig bis {new Date(prostUntil).toLocaleDateString("de-DE")}</li>}
              <li>✓ Einverständniserklärungen & Notfallkontakt</li>
            </ul>
            <button className="btn btn-primary mt-6 w-full" onClick={submit}>
              <ShieldCheck className="h-4 w-4" /> Zur Prüfung einreichen
            </button>
          </div>
        )}

        {error && (
          <p className="mt-4 flex items-center gap-2 text-sm text-red-400" role="alert">
            <CircleAlert className="h-4 w-4" /> {error}
          </p>
        )}

        {cur !== "review" && (
          <div className="mt-6 flex justify-between">
            <button className="btn btn-ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>Zurück</button>
            <button className="btn btn-primary" onClick={next}>Weiter</button>
          </div>
        )}
      </div>
    </div>
  );
}

function FileDrop({ label, accept, value, onChange }: { label: string; accept: string; value?: string; onChange: (url: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [isPdf, setIsPdf] = useState(false);
  return (
    <button type="button" onClick={() => ref.current?.click()} className={cn("relative grid aspect-[16/10] place-items-center overflow-hidden rounded-xl border-2 border-dashed text-sm", value ? "border-emerald-500/50" : "border-line hover:border-magenta/60")}>
      {value && !isPdf ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt={label} className="absolute inset-0 h-full w-full object-cover opacity-70" />
      ) : null}
      <span className="relative flex flex-col items-center gap-1">
        {value ? <Check className="h-6 w-6 text-emerald-400" /> : <Upload className="h-6 w-6 text-muted" />}
        <span className="glass rounded-full px-2 py-0.5">{value ? `${label} ✓` : label}</span>
      </span>
      <input
        ref={ref}
        type="file"
        accept={accept}
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setIsPdf(f.type === "application/pdf");
          // Produktion: Upload via signierter URL in privaten Bucket `kyc` (nur Prüfteam lesbar)
          onChange(URL.createObjectURL(f));
        }}
      />
    </button>
  );
}

function SelfieRecorder({ value, onChange }: { value?: string; onChange: (url: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const [state, setState] = useState<"idle" | "preview" | "recording" | "done" | "error">(value ? "done" : "idle");
  const [count, setCount] = useState(5);
  const [gesture] = useState(() => GESTURES[Math.floor(Math.random() * GESTURES.length)]);
  const uploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  const startCam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setState("preview");
    } catch {
      setState("error");
    }
  };

  const record = () => {
    if (!streamRef.current) return;
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(streamRef.current);
    recRef.current = rec;
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => {
      onChange(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })));
      streamRef.current?.getTracks().forEach((t) => t.stop());
      setState("done");
    };
    rec.start();
    setState("recording");
    let n = 5;
    setCount(n);
    const t = setInterval(() => {
      n -= 1;
      setCount(n);
      if (n <= 0) {
        clearInterval(t);
        rec.stop();
      }
    }, 1000);
  };

  return (
    <div>
      <h2 className="font-serif text-xl">Selfie-Video (Liveness-Check)</h2>
      <p className="mt-1 text-sm text-muted">
        Nimm ein 5-Sekunden-Video auf. Halte dabei deinen Ausweis neben dein Gesicht und führe diese Geste aus:{" "}
        <span className="font-semibold text-magenta">„{gesture}“</span>
      </p>
      <div className="relative mt-4 aspect-video overflow-hidden rounded-2xl bg-black">
        {state === "done" && value ? (
          <video src={value} controls playsInline className="h-full w-full object-cover" />
        ) : (
          <video ref={videoRef} muted playsInline className="h-full w-full -scale-x-100 object-cover" />
        )}
        {state === "idle" && (
          <div className="absolute inset-0 grid place-items-center">
            <button className="btn btn-primary" onClick={startCam}><Camera className="h-4 w-4" /> Kamera starten</button>
          </div>
        )}
        {state === "error" && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted">
            Kein Kamerazugriff. Bitte Berechtigung erteilen oder ein Video hochladen.
          </div>
        )}
        {state === "recording" && (
          <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-red-600 px-3 py-1 text-sm font-bold">
            <span className="h-2 w-2 animate-pulse rounded-full bg-white" /> REC {count}s
          </div>
        )}
        {state !== "done" && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="h-[70%] aspect-[3/4] rounded-[50%] border-2 border-dashed border-white/40" />
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {state === "preview" && <button className="btn btn-primary" onClick={record}><Video className="h-4 w-4" /> Aufnahme starten</button>}
        {state === "done" && <button className="btn btn-ghost" onClick={() => { setState("idle"); }}>Neu aufnehmen</button>}
        <button className="btn btn-ghost" onClick={() => uploadRef.current?.click()}><Upload className="h-4 w-4" /> Video hochladen</button>
        <input
          ref={uploadRef}
          type="file"
          accept="video/*"
          capture="user"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              onChange(URL.createObjectURL(f));
              setState("done");
            }
          }}
        />
      </div>
    </div>
  );
}
