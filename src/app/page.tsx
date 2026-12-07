import { Suspense } from "react";
import { StudentApp } from "@/components/campus/student-app";
import { PageShell } from "@/components/page-shell";

type Params = Promise<{ campus?: string | string[] }>;

/** Reads ?campus= inside Suspense so the rest of the page can still be prerendered. */
async function App({ searchParams }: { searchParams: Params }) {
  const { campus } = await searchParams;
  return <StudentApp campus={campus === "nmiet" ? "nmiet" : "demo"} />;
}

export default function Home({ searchParams }: { searchParams: Params }) {
  return (
    <PageShell>
      <Suspense fallback={<StudentApp />}>
        <App searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}
