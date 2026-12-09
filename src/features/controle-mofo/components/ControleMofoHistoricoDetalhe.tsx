'use client';

import type { TipoOlhada } from '@/domain/controle-mofo/controle-mofo-fila';
import {
  ROTULO_LOCAL_MOFO,
  ROTULO_TIPO_NAO_CONFORMIDADE,
} from '@/domain/controle-mofo/controle-mofo-nao-conformidade';
import {
  ROTULO_MOTIVO,
  ROTULO_TIPO_OLHADA,
  controleMofoApresentacao,
} from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';

type Props = {
  pacote: PacoteTela;
  fotos: Record<string, string>;
};

export function ControleMofoHistoricoDetalhe({ pacote, fotos }: Props) {
  const fotosPacote = [
    pacote.fotoLancamentoPath
      ? { path: pacote.fotoLancamentoPath, rotulo: 'Foto do lançamento' }
      : null,
    pacote.fotoMofoPath ? { path: pacote.fotoMofoPath, rotulo: 'Foto da não conformidade' } : null,
  ].filter((foto): foto is { path: string; rotulo: string } => foto != null);

  return (
    <div className="flex flex-col gap-3 bg-stone-50 px-3 py-3">
      <ul className="flex flex-col gap-2">
        {pacote.olhadas.length === 0 ? (
          <li className="text-sm text-stone-500">Sem olhada.</li>
        ) : (
          pacote.olhadas.map((olhada) => (
            <li key={olhada.id} className="text-sm text-stone-700">
              <span className="font-medium">{ROTULO_TIPO_OLHADA[olhada.tipo]}</span>
              {' · '}
              {olhada.usuarioNome}
              {' · '}
              <span className="font-mono tabular-nums">{controleMofoApresentacao.instante(olhada.olhadoEm)}</span>
              <NotaOlhada pacote={pacote} tipo={olhada.tipo} />
            </li>
          ))
        )}
      </ul>
      <Classificacao pacote={pacote} />
      {pacote.encerramentoMotivo ? (
        <p className="text-sm text-stone-700">Motivo: {ROTULO_MOTIVO[pacote.encerramentoMotivo]}</p>
      ) : null}
      {fotosPacote.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {fotosPacote.map((foto) => (
            <FotoAssinada key={foto.path} path={foto.path} url={fotos[foto.path]} rotulo={foto.rotulo} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Classificacao({ pacote }: { pacote: PacoteTela }) {
  if (!pacote.naoConformidadeTipo) return null;
  const tipo = ROTULO_TIPO_NAO_CONFORMIDADE[pacote.naoConformidadeTipo];
  const local = pacote.mofoLocal ? ROTULO_LOCAL_MOFO[pacote.mofoLocal] : null;
  return (
    <p className="text-sm text-stone-700">
      {tipo}
      {local ? ` · ${local}` : ''}
    </p>
  );
}

function NotaOlhada({ pacote, tipo }: { pacote: PacoteTela; tipo: TipoOlhada }) {
  const nota =
    tipo === 'lancamento'
      ? pacote.observacaoLancamento
      : tipo === 'mofo'
        ? pacote.observacaoMofo
        : tipo === 'encerramento'
          ? pacote.observacaoEncerramento
          : null;
  if (!nota) return null;
  return <span className="mt-0.5 block text-stone-600">{nota}</span>;
}

function FotoAssinada({ path, url, rotulo }: { path: string; url: string | undefined; rotulo: string }) {
  if (!url) return <p className="text-sm text-stone-500">{rotulo}: foto indisponível.</p>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="block w-28 overflow-hidden rounded-xl border border-stone-200 bg-white"
      title={path}
    >
      {/* URL assinada e temporária; next/image exigiria o host do storage. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={rotulo}
        loading="lazy"
        decoding="async"
        fetchPriority="low"
        className="h-28 w-full object-cover"
      />
      <span className="block px-2 py-1 text-xs text-stone-600">{rotulo}</span>
    </a>
  );
}
