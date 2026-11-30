"use client";
import { forwardRef } from "react";
import { navigate, toHash } from "./navigation";

type Props = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string; prefetch?: boolean; replace?: boolean; scroll?: boolean };

/** Vorschau-Ersatz für next/link mit Hash-Routing */
const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, onClick, prefetch: _p, replace, scroll: _s, ...rest }, ref) {
  void _p;
  void _s;
  return (
    <a
      ref={ref}
      href={toHash(href)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !href.startsWith("/")) return;
        e.preventDefault();
        navigate(href, replace);
      }}
      {...rest}
    />
  );
});
export default Link;
