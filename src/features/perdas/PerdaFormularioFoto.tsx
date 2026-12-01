import { urlMiniaturaPerda } from './perda-foto-url';

type PerdaFormularioFotoProps = { fotoId: string; fotoUrl: string };

/** Miniatura da foto já salva; abre a página original no Drive em outra aba. */
export default function PerdaFormularioFoto({ fotoId, fotoUrl }: PerdaFormularioFotoProps) {
  return (
    <a
      href={fotoUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Abrir foto salva em outra aba"
      className="block h-24 w-24 overflow-hidden rounded-xl border border-stone-200 bg-stone-50"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={urlMiniaturaPerda(fotoId)}
        alt="Foto salva da perda"
        className="h-full w-full object-cover"
      />
    </a>
  );
}
