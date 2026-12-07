import type { Metadata } from "next";
import { OfficerDashboard } from "@/components/campus/officer-dashboard";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Nodal officer dashboard · Saavdhan Campus" };

export default function OfficerPage() {
  return (
    <PageShell>
      <OfficerDashboard />
    </PageShell>
  );
}
