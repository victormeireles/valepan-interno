import PhotoManager from '@/components/PhotoManager';

type FotoVistaProps = {
  titulo: string;
  url: string | null;
  id: string | null;
  destaque?: boolean;
};

export function FotoVista({ titulo, url, id, destaque = false }: FotoVistaProps) {
  if (!url) return null;
  const tituloClasse = destaque
    ? 'text-sm font-semibold text-stone-900'
    : 'text-[11px] font-semibold uppercase tracking-wide text-stone-500';
  const caixa = destaque
    ? 'space-y-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm'
    : 'space-y-2';

  return (
    <section className={caixa}>
      <h2 className={tituloClasse}>{titulo}</h2>
      <PhotoManager
        photoUrl={url}
        photoId={id ?? undefined}
        onPhotoRemove={() => undefined}
        showRemoveButton={false}
      />
    </section>
  );
}
