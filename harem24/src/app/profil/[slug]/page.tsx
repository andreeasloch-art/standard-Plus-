"use client";

import { notFound, useParams } from "next/navigation";
import { useEffect } from "react";
import { getProfile } from "@/lib/demo-data";
import { useUI } from "@/lib/ui";
import { HomeView } from "@/components/home/HomeView";

/** Deep-Link: zeigt die Startseite und öffnet das Profil-Pop-up */
export default function ProfileDeepLink() {
  const { slug } = useParams<{ slug: string }>();
  const profile = getProfile(slug);
  useEffect(() => {
    if (profile && !useUI.getState().stack.length) useUI.getState().open({ t: "profile", id: profile.id });
  }, [profile]);
  if (!profile) notFound();
  return <HomeView />;
}
