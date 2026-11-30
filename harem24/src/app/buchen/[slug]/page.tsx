"use client";

import { notFound, useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { getProfile } from "@/lib/demo-data";
import { BookingForm } from "@/components/BookingForm";

export default function Page() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}

function Inner() {
  const { slug } = useParams<{ slug: string }>();
  const angebot = useSearchParams().get("angebot");
  const profile = getProfile(slug);
  if (!profile) notFound();
  return <BookingForm profile={profile} initialOffer={angebot} />;
}
