"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useUI } from "@/lib/ui";
import { cn } from "@/lib/utils";

export type SheetVariant = "center" | "panel" | "panel-left" | "full";

function useIsMobile() {
  const [m, setM] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(max-width: 639px)");
    const f = () => setM(q.matches);
    f();
    q.addEventListener("change", f);
    return () => q.removeEventListener("change", f);
  }, []);
  return m;
}

const SIZES = { sm: "sm:max-w-md", md: "sm:max-w-xl", lg: "sm:max-w-3xl", xl: "sm:max-w-5xl" };

/**
 * Einheitliches Pop-up:
 *  - Desktop: zentriert (Fade + leichtes Hochskalieren, 200 ms) oder Slide-in-Panel von rechts
 *  - Mobil: Bottom-Sheet, schließen per Wischen nach unten
 *  - Überall: X, Klick daneben, Esc, Browser-Zurück
 */
export function Sheet({
  title,
  children,
  footer,
  header,
  variant = "center",
  size = "md",
  depth = 0,
  bodyClassName,
  hideClose,
  label,
  onClose,
}: {
  title?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** eigener Kopfbereich (z. B. großes Profilbild) – ersetzt die Titelzeile */
  header?: React.ReactNode;
  variant?: SheetVariant;
  size?: keyof typeof SIZES;
  depth?: number;
  bodyClassName?: string;
  hideClose?: boolean;
  label?: string;
  /** Für Pop-ups außerhalb des globalen Stacks */
  onClose?: () => void;
}) {
  const uiClose = useUI((s) => s.close);
  const close = onClose ?? uiClose;
  const mobile = useIsMobile();
  const [shown, setShown] = useState(false);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<number | null>(null);
  const closing = useRef(false);

  useEffect(() => {
    const r = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(r);
  }, []);

  const requestClose = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    setShown(false);
    setTimeout(close, 190);
  }, [close]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (onClose || useUI.getState().stack.length - 1 === depth)) requestClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [depth, requestClose, onClose]);

  const left = variant === "panel-left";
  const bottomSheet = mobile && variant !== "full" && !left;
  const panel = !mobile && variant === "panel";

  const onDown = (e: React.PointerEvent) => {
    if (!bottomSheet && variant !== "full") return;
    if ((e.target as HTMLElement).closest("button,a,input,select,textarea")) return;
    dragStart.current = e.clientY;
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (dragStart.current === null) return;
    setDrag(Math.max(0, e.clientY - dragStart.current));
  };
  const onUp = () => {
    if (dragStart.current === null) return;
    dragStart.current = null;
    setDragging(false);
    if (drag > 110) requestClose();
    setDrag(0);
  };

  let transform: string;
  if (bottomSheet) transform = shown ? `translateY(${drag}px)` : "translateY(100%)";
  else if (panel) transform = shown ? "translateX(0)" : "translateX(100%)";
  else if (left) transform = shown ? "translateX(0)" : "translateX(-100%)";
  else transform = shown ? `translateY(${drag}px) scale(1)` : "translateY(8px) scale(0.96)";

  return (
    <div className="fixed inset-0" style={{ zIndex: 70 + depth * 2 }} role="presentation">
      <div
        className={cn("absolute inset-0 bg-[#2b2b2b]/35 backdrop-blur-[2px] transition-opacity duration-200", shown ? "opacity-100" : "opacity-0")}
        onClick={requestClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal
        aria-label={label ?? (typeof title === "string" ? title : undefined)}
        className={cn(
          "popup absolute flex flex-col overflow-hidden transition-[transform,opacity] ease-out",
          dragging ? "duration-0" : "duration-200",
          shown ? "opacity-100" : "opacity-0",
          bottomSheet && "inset-x-0 bottom-0 max-h-[94dvh] rounded-t-2xl pb-[env(safe-area-inset-bottom)]",
          panel && "inset-y-0 right-0 w-[min(620px,100vw)] rounded-l-2xl",
          left && "inset-y-0 left-0 w-[min(400px,88vw)] rounded-r-2xl",
          !bottomSheet && !panel && variant === "center" && cn("left-1/2 top-1/2 max-h-[90dvh] w-[calc(100vw-2rem)] rounded-2xl", SIZES[size]),
          variant === "full" && "inset-0 sm:inset-3 sm:rounded-2xl",
        )}
        style={!bottomSheet && !panel && variant === "center" ? { transform: `translate(-50%, -50%) ${transform}` } : { transform }}
      >
        <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} className={cn((bottomSheet || variant === "full") && "touch-none")}>
          {bottomSheet && <div className="mx-auto mt-2.5 h-1.5 w-11 rounded-full bg-ink/25" aria-hidden />}
          {header ?? (
            <div className="flex items-center gap-3 px-5 pb-3 pt-4">
              <div className="min-w-0 flex-1 font-serif text-2xl">{title}</div>
            </div>
          )}
        </div>
        {!hideClose && (
          <button
            onClick={requestClose}
            aria-label="Schließen"
            className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink shadow-sm transition hover:scale-105"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", bodyClassName ?? "px-5 pb-5")}>{children}</div>
        {footer && <div className="border-t border-line bg-white px-4 py-3">{footer}</div>}
      </div>
    </div>
  );
}
