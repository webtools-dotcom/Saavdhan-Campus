import type { Metadata } from "next";
import { Suspense } from "react";
import { OfficerTabs } from "@/components/campus/officer-tabs";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Nodal officer dashboard · Saavdhan Campus" };

type Params = Promise<{ campus?: string | string[] }>;

/** Reads ?campus= inside Suspense so the rest of the page can still be prerendered. */
async function Tabs({ searchParams }: { searchParams: Params }) {
  const { campus } = await searchParams;
  return <OfficerTabs initial={campus === "nmiet" ? "nmiet" : "demo"} />;
}

export default function OfficerPage({ searchParams }: { searchParams: Params }) {
  return (
    <PageShell>
      <Suspense fallback={null}>
        <Tabs searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}
