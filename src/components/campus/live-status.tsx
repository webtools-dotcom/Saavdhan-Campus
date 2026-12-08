/** "Live" status pill shared by the officer desk and the pilot; turns red while polling fails. */
export function LiveStatus({ error }: { error: boolean }) {
  return (
    <p
      className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground"
      aria-live="polite"
    >
      <span className="relative flex size-2" aria-hidden="true">
        {!error && (
          <span className="absolute inline-flex size-full rounded-full bg-primary opacity-60 motion-safe:animate-ping" />
        )}
        <span
          className={`relative inline-flex size-2 rounded-full ${error ? "bg-destructive" : "bg-primary"}`}
        />
      </span>
      {error ? "Connection lost, retrying" : "Live · updates every 5 seconds"}
    </p>
  );
}
