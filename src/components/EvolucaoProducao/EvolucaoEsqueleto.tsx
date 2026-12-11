export function EvolucaoEsqueleto() {
  return (
    <div className="space-y-3">
      <p role="status" className="text-sm text-stone-600">
        Lendo as últimas 12 semanas
      </p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-36 animate-pulse rounded-xl border border-stone-200 bg-stone-100 motion-reduce:animate-none"
          />
        ))}
      </div>
    </div>
  );
}
