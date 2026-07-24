export default function Loading() {
  return (
    <div className="animate-pulse">
      <div className="mb-8 space-y-3">
        <div className="h-3 w-28 rounded-full bg-[color-mix(in_oklab,var(--fg)_8%,transparent)]" />
        <div className="h-8 w-2/3 rounded-xl bg-[color-mix(in_oklab,var(--fg)_8%,transparent)]" />
        <div className="h-4 w-1/2 rounded-lg bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-3xl bg-[color-mix(in_oklab,var(--fg)_6%,transparent)]"
          />
        ))}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <div className="h-80 rounded-3xl bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] lg:col-span-3" />
        <div className="h-80 rounded-3xl bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] lg:col-span-2" />
      </div>
    </div>
  );
}
