import Link from "next/link";

export function LoginHint({ text }: { text: string }) {
  return (
    <div className="py-8 text-center">
      <p className="text-muted">{text}</p>
      <div className="mt-4 flex justify-center gap-2">
        <Link href="/anmelden" className="btn btn-ghost">Anmelden</Link>
        <Link href="/registrieren" className="btn btn-primary">Registrieren</Link>
      </div>
    </div>
  );
}
