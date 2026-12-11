'use client';

import { Button } from '@/components/ui/Button';
import {
  tituloDiaOrdem,
  type OrdemAnteriorCartao,
  type OrdemAnteriorFaixa,
} from '@/domain/producao-etapa/ordem-anterior-lancamento';

const TITULO_ID = 'ordem-anterior-escolha-titulo';

const ROTULO_FAIXA: Record<OrdemAnteriorFaixa, string> = {
  'ja-boleado': 'Já boleado',
  'ja-assado': 'Já assado',
  'voce-abriu': 'Você abriu',
};

export type OrdemAnteriorEscolhaDialogProps = {
  cartoes: OrdemAnteriorCartao[];
  rotuloLote: string;
  marcadoId: string | null;
  onMarcar: (id: string) => void;
  onLancar: () => void;
  onVoltar: () => void;
  lancando: boolean;
};

function classeFaixa(faixa: OrdemAnteriorFaixa): string {
  if (faixa === 'voce-abriu') return 'bg-stone-100 text-stone-600';
  return 'bg-amber-100 text-amber-800';
}

function ChipFaixa({ rotulo, classe }: { rotulo: string; classe: string }) {
  return (
    <span
      className={[
        'rounded-full px-1.5 py-0.5 uppercase text-[11px] font-bold',
        classe,
      ].join(' ')}
    >
      {rotulo}
    </span>
  );
}

function FaixasCartao({ cartao }: { cartao: OrdemAnteriorCartao }) {
  return (
    <>
      {cartao.faixa ? (
        <ChipFaixa rotulo={ROTULO_FAIXA[cartao.faixa]} classe={classeFaixa(cartao.faixa)} />
      ) : null}
      {cartao.vaiReabrir ? (
        <ChipFaixa rotulo="Vai reabrir" classe="bg-amber-100 text-amber-800" />
      ) : null}
    </>
  );
}

function LinhaDia({ cartao }: { cartao: OrdemAnteriorCartao }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="text-lg font-extrabold tabular-nums text-text-strong">
        {tituloDiaOrdem(cartao.dataProducao)}
      </span>
      <FaixasCartao cartao={cartao} />
    </span>
  );
}

function TagAssadeira({ nome }: { nome: string }) {
  return (
    <span
      className="inline-flex max-w-[7.5rem] shrink-0 items-center rounded-full px-1.5 py-0.5 text-xs font-semibold"
      style={{ backgroundColor: '#f3e8e4', color: '#6b4a42' }}
    >
      <span className="truncate">{nome}</span>
    </span>
  );
}

function QuantidadeCartao({ cartao }: { cartao: OrdemAnteriorCartao }) {
  return (
    <span className="shrink-0 font-mono text-sm tabular-nums text-text-muted">
      <strong className="font-bold tabular-nums text-text-strong">{cartao.produzido}</strong>
      {` ${cartao.unidade} / ${cartao.meta} ${cartao.unidade}`}
    </span>
  );
}

function LinhaProducao({ cartao }: { cartao: OrdemAnteriorCartao }) {
  return (
    <span className="flex items-center gap-1.5">
      <span aria-hidden="true" className="h-[9px] w-[9px] shrink-0 rounded-full bg-[#ea580c]" />
      {cartao.assadeira ? <TagAssadeira nome={cartao.assadeira} /> : null}
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-text-strong">
        {cartao.produto}
      </span>
      <QuantidadeCartao cartao={cartao} />
    </span>
  );
}

function larguraPreenchimento(produzido: number, meta: number): number {
  if (meta <= 0) return 0;
  return Math.min(100, Math.round((produzido / meta) * 100));
}

function BarraCartao({ produzido, meta }: { produzido: number; meta: number }) {
  const largura = larguraPreenchimento(produzido, meta);
  return (
    <span className="block h-[4px] overflow-hidden rounded-full bg-stone-200">
      <span className="block h-full rounded-full bg-[#ea580c]" style={{ width: `${largura}%` }} />
    </span>
  );
}

function RadioCartao({ marcado }: { marcado: boolean }) {
  const borda = marcado ? 'border-[5px] border-amber-600' : 'border-2 border-stone-300';
  return (
    <span
      aria-hidden="true"
      className={['mt-1 h-5 w-5 shrink-0 rounded-full bg-surface', borda].join(' ')}
    />
  );
}

function bordaCartao(marcado: boolean): string {
  if (marcado) return 'border-2 border-solid border-[#d97706]';
  return 'border-2 border-solid border-stone-200';
}

function CartaoEscolha({
  cartao,
  marcado,
  onMarcar,
}: {
  cartao: OrdemAnteriorCartao;
  marcado: boolean;
  onMarcar: (id: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onMarcar(cartao.ordemProducaoId)}
      aria-pressed={marcado}
      className={[
        'flex min-h-11 w-full items-start gap-3 rounded-xl bg-surface px-3 py-2.5 text-left',
        bordaCartao(marcado),
      ].join(' ')}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <LinhaDia cartao={cartao} />
        <LinhaProducao cartao={cartao} />
        <BarraCartao produzido={cartao.produzido} meta={cartao.meta} />
      </span>
      <RadioCartao marcado={marcado} />
    </button>
  );
}

function AcoesEscolha({
  lancando,
  onLancar,
  onVoltar,
}: {
  lancando: boolean;
  onLancar: () => void;
  onVoltar: () => void;
}) {
  return (
    <div className="mt-4 flex flex-col gap-2">
      <Button
        type="button"
        variant="primary"
        size="lg"
        fullWidth
        onClick={onLancar}
        disabled={lancando}
      >
        Lançar
      </Button>
      <Button type="button" variant="ghost" size="lg" fullWidth onClick={onVoltar}>
        Voltar
      </Button>
    </div>
  );
}

export function OrdemAnteriorEscolhaDialog({
  cartoes,
  rotuloLote,
  marcadoId,
  onMarcar,
  onLancar,
  onVoltar,
  lancando,
}: OrdemAnteriorEscolhaDialogProps) {
  if (cartoes.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITULO_ID}
        className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-xl border border-border-default bg-surface p-6 shadow-sm"
      >
        <h2 id={TITULO_ID} className="text-xl font-bold text-text-strong">
          {`Lote · ${rotuloLote}`}
        </h2>
        <div className="mt-4 flex flex-col gap-2">
          {cartoes.map((cartao) => (
            <CartaoEscolha
              key={cartao.ordemProducaoId}
              cartao={cartao}
              marcado={cartao.ordemProducaoId === marcadoId}
              onMarcar={onMarcar}
            />
          ))}
        </div>
        <AcoesEscolha lancando={lancando} onLancar={onLancar} onVoltar={onVoltar} />
      </div>
    </div>
  );
}

export default OrdemAnteriorEscolhaDialog;
