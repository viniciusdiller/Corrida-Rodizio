"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { TrafficSection } from "@/lib/admin/statistics";

const informationPages = new Set(["/terms", "/privacy", "/quem-somos", "/contato"]);

function getSection(pathname: string): TrafficSection | undefined {
  if (pathname === "/") return "home";
  if (/^\/sala\/[^/]+(?:\/qr)?$/.test(pathname)) return "races";
  if (pathname === "/como-funciona" || pathname === "/faq" || /^\/guia(?:\/[^/]+)?$/.test(pathname)) {
    return "guides";
  }
  if (informationPages.has(pathname)) return "other";
}

export function PageViewAnalytics() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || lastPath.current === pathname) return;
    lastPath.current = pathname;

    const section = getSection(pathname);
    if (!section) return;

    void fetch("/api/analytics/page-view", {
      method: "POST",
      body: section,
      keepalive: true,
      credentials: "omit",
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}
