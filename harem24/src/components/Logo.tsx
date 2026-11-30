import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("font-serif text-2xl font-semibold tracking-tight", className)}>
      <span className="italic text-ink">Harem</span>
      <span className="text-magenta drop-shadow-[0_0_12px_#ff2e88aa]">24</span>
    </Link>
  );
}
