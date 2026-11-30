import Link from "next/link";
import { notFound } from "next/navigation";
import { PAGES } from "@/lib/legal";


export default async function LegalPage({ params }: { params: Promise<{ seite: string }> }) {
  const { seite } = await params;
  const page = PAGES[seite];
  if (!page) notFound();
  return (
    <article className="mx-auto max-w-2xl space-y-4 py-6">
      <h1 className="font-serif text-4xl">{page.title}</h1>
      {page.body.map((p, i) => (
        <p key={i} className="leading-relaxed text-ink/85">{p}</p>
      ))}
      <Link href="/" className="btn btn-ghost">← Startseite</Link>
    </article>
  );
}
