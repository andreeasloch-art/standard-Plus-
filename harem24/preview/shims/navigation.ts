"use client";
/**
 * Vorschau-Ersatz für next/navigation: Hash-Routing (#/pfad?query), damit die App
 * als einzelne Datei ohne Server läuft.
 */
import { createContext, useContext, useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  window.addEventListener("popstate", cb);
  return () => {
    window.removeEventListener("hashchange", cb);
    window.removeEventListener("popstate", cb);
  };
}
const getHash = () => (typeof window === "undefined" ? "" : window.location.hash);

export function parseHash(hash: string) {
  const raw = hash.replace(/^#/, "") || "/";
  const [path, query = ""] = raw.split("?");
  return { path: path || "/", query };
}

export function useHash() {
  return useSyncExternalStore(subscribe, getHash, () => "");
}

export function toHash(href: string) {
  return href.startsWith("/") ? `#${href}` : href;
}

export function navigate(href: string, replace = false) {
  const h = toHash(href);
  if (replace) window.history.replaceState(window.history.state, "", h);
  else window.location.hash = h.replace(/^#/, "");
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  window.scrollTo(0, 0);
}

export function useRouter() {
  return {
    push: (href: string) => navigate(href),
    replace: (href: string) => navigate(href, true),
    back: () => window.history.back(),
    forward: () => window.history.forward(),
    refresh: () => {},
    prefetch: () => {},
  };
}

export function usePathname() {
  return parseHash(useHash()).path;
}

export function useSearchParams() {
  return new URLSearchParams(parseHash(useHash()).query);
}

export const ParamsContext = createContext<Record<string, string>>({});
export function useParams<T extends Record<string, string>>() {
  return useContext(ParamsContext) as T;
}

export class NotFoundError extends Error {}
export function notFound(): never {
  throw new NotFoundError("not found");
}
export function redirect(href: string): never {
  navigate(href, true);
  throw new NotFoundError("redirect");
}
