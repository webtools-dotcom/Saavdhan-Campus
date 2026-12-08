import { BookOpen } from "lucide-react";
import { SOURCES } from "@/lib/sources";

/** Citations for every medical rule and legal duty the app relies on. */
export function SourcesFooter() {
  return (
    <footer id="sources" className="border-t bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <BookOpen className="size-4 text-muted-foreground" aria-hidden="true" />
          Sources
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Every category, date and checklist item in this app follows these documents. Medical
          guidance here is first aid, not a diagnosis: see a doctor after any bite.
        </p>
        <ol className="mt-6 grid gap-x-8 gap-y-4 text-sm md:grid-cols-2">
          {SOURCES.map((s, i) => (
            <li key={s.url} className="flex gap-3">
              <span className="font-mono text-xs text-muted-foreground tabular-nums">{i + 1}.</span>
              <div className="min-w-0">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {s.title}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <p className="text-muted-foreground">{s.publisher}</p>
                <p className="mt-0.5 text-muted-foreground">Backs: {s.backs}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </footer>
  );
}
