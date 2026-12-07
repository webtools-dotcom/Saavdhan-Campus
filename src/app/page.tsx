import { SiteHeader } from "@/components/site-header";
import { SITE } from "@/lib/site";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <section className="mx-auto max-w-3xl px-4 py-24 sm:px-6">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">{SITE.name}</h1>
          <p className="mt-5 text-lg text-muted-foreground">{SITE.tagline}</p>
        </section>
      </main>
    </div>
  );
}
