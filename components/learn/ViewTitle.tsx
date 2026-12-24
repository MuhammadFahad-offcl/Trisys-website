export function ViewTitle({ title, detail }: { title: string; detail: string }) {
  return (
    <header>
      <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
      <p className="mt-1 text-base text-slate-600">{detail}</p>
    </header>
  );
}
