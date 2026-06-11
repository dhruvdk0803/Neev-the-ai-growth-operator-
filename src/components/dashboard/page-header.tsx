export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-black tracking-tight">{title}</h1>
        {description && <p className="mt-1.5 max-w-xl text-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}

export function EmptyReport({ label }: { label: string }) {
  return (
    <div className="card flex flex-col items-center justify-center px-8 py-20 text-center">
      <p className="text-lg font-bold">{label} isn&apos;t ready yet</p>
      <p className="mt-2 max-w-sm text-sm text-muted">
        It will appear here as soon as the analysis pipeline finishes this step. If no
        analysis is running, use “Re-run analysis” in the top bar.
      </p>
    </div>
  );
}
