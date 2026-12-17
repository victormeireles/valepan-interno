'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { lancarFalta, type FaltaListaItem } from '@/app/actions/pessoas-faltas-actions';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { ListColumnHeader } from '@/components/ui/ListColumnHeader';
import { ListRow } from '@/components/ui/ListRow';
import { Toast } from '@/components/ui/Toast';
import { Toolbar } from '@/components/ui/Toolbar';
import { Card } from '@/components/ui/Card';
import { FaltaAgrupamento, type FaltaPessoaLinha } from '@/domain/pessoas/falta-agrupamento';
import { FaltaContagem } from '@/domain/pessoas/falta-contagem';
import { FaltaPeriodoCalculo } from '@/domain/pessoas/falta-periodo';
import type { SituacaoDocumento } from '@/domain/pessoas/falta-documento-fila';
import { FaltaResumoCalculo } from '@/domain/pessoas/falta-resumo';
import {
  FALTA_SETOR_TIPO_PADRAO,
  FaltaSetorTipoFiltro,
  type FaltaSetorTipoFiltroValor,
} from '@/domain/pessoas/falta-setor-tipo-filtro';
import { SituacaoColaboradorRotulo } from '@/domain/pessoas/situacao-colaborador';
import { FaltaTotalPessoas, type PessoaBaseFalta } from '@/domain/pessoas/falta-total-pessoas';
import {
  FALTA_SITUACAO_PADRAO,
  FaltaSituacaoFiltro,
  type FaltaSituacaoFiltroValor,
} from '@/domain/pessoas/falta-situacao-filtro';
import { postFaltaAnexo } from '@/features/pessoas/falta-anexo-client';
import { compressImage } from '@/utils/imageCompression';
import {
  contarDocumento,
  filtrarDocumento,
  periodosDocumento,
  rotuloPorPessoa,
  seloPorPessoa,
  type FiltroDocumento,
} from '../faltas-lista-consulta';
import { FaltaDatasMarca } from './FaltaDatasMarca';
import { FaltaDocumentoSelo } from './FaltaDocumentoSelo';
import { FaltasFiltrosBar } from './FaltasFiltrosBar';
import { FaltasDocumentoQuadro } from './FaltasDocumentoQuadro';
import { FaltasPessoaModal } from './FaltasPessoaModal';
import { FaltasResumoCards } from './FaltasResumoCards';
import { ColunaRotulo } from './ColunaRotulo';
import { FaltaLancamentoForm, type FaltaLancamentoEntrada } from './FaltaLancamentoForm';
import { PainelAcao } from './PainelAcao';

type Pessoa = { codigo: string; nome: string };

type Props = {
  itens: FaltaListaItem[];
  anterior: FaltaListaItem[];
  pessoas: Pessoa[];
  quadro: PessoaBaseFalta[];
  hoje: string;
  inicio: string;
  fim: string;
};

export function FaltasLista({ itens, anterior, pessoas, quadro, hoje, inicio, fim }: Props) {
  const router = useRouter();
  const [classificacao, setClassificacao] = useState('injustificada');
  const [situacao, setSituacao] = useState<FaltaSituacaoFiltroValor>(FALTA_SITUACAO_PADRAO);
  const [setorTipo, setSetorTipo] = useState<FaltaSetorTipoFiltroValor>(FALTA_SETOR_TIPO_PADRAO);
  const [termo, setTermo] = useState('');
  const [aberto, setAberto] = useState(false);
  const [pessoaCodigo, setPessoaCodigo] = useState<string | null>(null);
  const [pessoaId, setPessoaId] = useState('');
  const [aviso, setAviso] = useState<{ texto: string; ok: boolean } | null>(null);
  const [limite, setLimite] = useState(40);
  const [pendente, setPendente] = useState(false);
  const [filtroDocumento, setFiltroDocumento] = useState<FiltroDocumento | null>(null);
  const situacaoFiltro = useMemo(() => new FaltaSituacaoFiltro(), []);
  const setorFiltro = useMemo(() => new FaltaSetorTipoFiltro(), []);
  const noSetor = useMemo(() => setorFiltro.aplicar(itens, setorTipo), [itens, setorTipo, setorFiltro]);
  const noSetorAnterior = useMemo(
    () => setorFiltro.aplicar(anterior, setorTipo),
    [anterior, setorTipo, setorFiltro],
  );
  const noEscopo = useMemo(
    () => situacaoFiltro.aplicar(noSetor, situacao),
    [noSetor, situacao, situacaoFiltro],
  );
  const noEscopoAnterior = useMemo(
    () => situacaoFiltro.aplicar(noSetorAnterior, situacao),
    [noSetorAnterior, situacao, situacaoFiltro],
  );
  const totalPessoas = useMemo(
    () => new FaltaTotalPessoas().contar(quadro, itens, { situacao, setorTipo }),
    [quadro, itens, situacao, setorTipo],
  );
  const atuais = useMemo(() => porClassificacao(noEscopo, classificacao), [noEscopo, classificacao]);
  const anteriores = useMemo(
    () => porClassificacao(noEscopoAnterior, classificacao),
    [noEscopoAnterior, classificacao],
  );
  const filtrados = useMemo(() => porNome(atuais, termo), [atuais, termo]);
  const pessoasLista = useMemo(() => new FaltaAgrupamento().porPessoa(filtrados, (item) => contaNoFiltro(item, classificacao)), [filtrados, classificacao]);
  const periodos = useMemo(() => periodosDocumento(noEscopo, hoje), [noEscopo, hoje]);
  const documento = useMemo(() => contarDocumento(periodos), [periodos]);
  const pessoasVisiveis = useMemo(
    () => filtrarDocumento(pessoasLista, documento, filtroDocumento),
    [pessoasLista, documento, filtroDocumento],
  );
  const rotulos = useMemo(() => rotuloPorPessoa(filtrados), [filtrados]);
  const resumo = useMemo(() => {
    const conta = (item: FaltaListaItem) => contaNoFiltro(item, classificacao);
    return new FaltaResumoCalculo().comparar(atuais.filter(conta), anteriores.filter(conta));
  }, [atuais, anteriores, classificacao]);
  const abertas = filtrados.filter((item) => item.codigo === pessoaCodigo && !item.cancelada);
  const selos = useMemo(() => seloPorPessoa(pessoasVisiveis, periodos), [pessoasVisiveis, periodos]);
  const pessoaAberta = pessoasVisiveis.find((pessoa) => pessoa.codigo === pessoaCodigo);

  async function lancar({ arquivo, ...falta }: FaltaLancamentoEntrada) {
    setPendente(true);
    const resultado = await lancarFalta({ codigo: pessoaId, ...falta });
    let anexoOk = true;
    if (resultado.ok && arquivo) {
      try {
        anexoOk = await enviarAnexoNoFim(arquivo, resultado.ids);
      } catch {
        anexoOk = false;
      }
    }
    setPendente(false);
    setAviso({
      texto: anexoOk ? resultado.mensagem : `${resultado.mensagem} Falha ao enviar o anexo.`,
      ok: resultado.ok && anexoOk,
    });
    if (resultado.ok) {
      setAberto(false);
      router.refresh();
    }
  }

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col overflow-x-hidden">
      <Toolbar
        title="Faltas"
        sticky={false}
        flush
        resumo={legenda(classificacao)
          ? `${resumo.faltas.toLocaleString('pt-BR')} ${legenda(classificacao)} no período`
          : `${resumo.faltas.toLocaleString('pt-BR')} no período`}
        actions={
          <Button
            size="lg"
            icon="event_busy"
            fullWidth
            className="sm:w-auto"
            onClick={() => setAberto(true)}
          >
            Lançar falta
          </Button>
        }
      />
      <FaltasFiltrosBar
        inicio={inicio}
        fim={fim}
        situacao={situacao}
        setorTipo={setorTipo}
        classificacao={classificacao}
        termo={termo}
        onPeriodo={(de, ate) => aplicarPeriodo(router, de, ate)}
        onSituacao={(valor) => {
          setSituacao(valor);
          setLimite(40);
        }}
        onSetorTipo={(valor) => {
          setSetorTipo(valor);
          setLimite(40);
        }}
        onClassificacao={(valor) => {
          setClassificacao(valor);
          setLimite(40);
        }}
        onTermo={setTermo}
      />
      <FaltasResumoCards resumo={resumo} total={totalPessoas} />
      <FaltasDocumentoQuadro
        paraHoje={documento.paraHoje}
        atrasados={documento.atrasados}
        filtro={filtroDocumento}
        onFiltrar={(valor) => {
          setFiltroDocumento(valor);
          setLimite(40);
        }}
      />
      <div className="mt-4 min-w-0">
        {pessoasVisiveis.length === 0 ? (
          <EmptyState icon="event_busy" title="Nenhuma falta no filtro." />
        ) : (
          <Card padding="none">
            <div className="hidden md:block">
              <ListColumnHeader
                leading="Colaborador"
                columns={[
                  { label: 'Documento', width: '9rem', align: 'left' },
                  { label: 'Faltas', width: '5rem', align: 'right' },
                  { label: 'Situação', width: '9rem', align: 'left' },
                  { label: 'Setor', width: '9rem', align: 'left' },
                  { label: 'Turno', width: '8rem', align: 'left' },
                ]}
                menuWidth="2.75rem"
              />
            </div>
            {pessoasVisiveis.slice(0, limite).map((pessoa, index) => (
              <ListRow
                key={pessoa.codigo}
                compact
                even={index % 2 === 1}
                title={pessoa.nome}
                subtitleWrap
                subtitle={
                  <>
                    {pessoa.codigo}
                    <FaltaDatasMarca periodos={rotulos.get(pessoa.codigo) ?? []} />
                  </>
                }
                onClick={() => setPessoaCodigo(pessoa.codigo)}
                columns={[
                  {
                    value: <ColunaRotulo label="Documento">{seloDaPessoa(selos.get(pessoa.codigo))}</ColunaRotulo>,
                    width: '9rem',
                    align: 'left',
                    tabular: false,
                  },
                  {
                    value: <ColunaRotulo label="Faltas">{pessoa.faltas.toLocaleString('pt-BR')}</ColunaRotulo>,
                    width: '5rem',
                    align: 'right',
                    tabular: true,
                  },
                  {
                    value: (
                      <ColunaRotulo label="Situação">
                        <Badge tone={tomSituacao(pessoa)}>{rotuloSituacao(pessoa)}</Badge>
                      </ColunaRotulo>
                    ),
                    width: '9rem',
                    align: 'left',
                    tabular: false,
                  },
                  {
                    value: <ColunaRotulo label="Setor">{pessoa.setorNome ?? '—'}</ColunaRotulo>,
                    width: '9rem',
                    align: 'left',
                    tabular: false,
                  },
                  {
                    value: <ColunaRotulo label="Turno">{pessoa.turnoNome ?? '—'}</ColunaRotulo>,
                    width: '8rem',
                    align: 'left',
                    tabular: false,
                  },
                ]}
                menu={
                  <IconButton
                    icon="visibility"
                    label={`Ver faltas de ${pessoa.nome}`}
                    size="md"
                    variant="surface"
                    onClick={() => setPessoaCodigo(pessoa.codigo)}
                  />
                }
              />
            ))}
          </Card>
        )}
        {pessoasVisiveis.length > limite ? (
          <div className="mt-3">
            <Button variant="secondary" size="lg" fullWidth className="sm:w-auto" onClick={() => setLimite((atual) => atual + 40)}>
              Mostrar mais
            </Button>
          </div>
        ) : null}
      </div>
      <PainelAcao aberto={aberto} titulo="Lançar falta" onFechar={() => setAberto(false)}>
        <FaltaLancamentoForm
          key={aberto ? 'aberto' : 'fechado'}
          pessoas={pessoas}
          pessoaId={pessoaId}
          pendente={pendente}
          onPessoa={setPessoaId}
          onEnviar={lancar}
        />
      </PainelAcao>
      {pessoaCodigo && pessoaAberta ? (
        <FaltasPessoaModal
          nome={pessoaAberta.nome}
          codigo={pessoaAberta.codigo}
          faltas={abertas}
          onFechar={() => setPessoaCodigo(null)}
          onAviso={(texto, ok) => setAviso({ texto, ok })}
          onMudou={(datas) => atualizarLista(router, inicio, fim, datas)}
        />
      ) : null}
      {aviso ? (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 z-[60] sm:left-auto sm:right-4 sm:max-w-sm">
          <Toast tone={aviso.ok ? 'success' : 'error'} onClose={() => setAviso(null)}>
            {aviso.texto}
          </Toast>
        </div>
      ) : null}
    </div>
  );
}

async function enviarAnexoNoFim(arquivo: File, ids: string[]): Promise<boolean> {
  const faltaId = ids[ids.length - 1];
  if (!faltaId) return false;
  const comprimido = await compressImage(arquivo, 4);
  const enviado = await postFaltaAnexo(faltaId, comprimido);
  return enviado.ok;
}

function contaNoFiltro(item: FaltaListaItem, filtro: string): boolean {
  return new FaltaContagem().contaNoFiltro(item.classificacao, filtro);
}

function porClassificacao(itens: FaltaListaItem[], classificacao: string): FaltaListaItem[] {
  if (!classificacao) return itens;
  return itens.filter((item) => item.classificacao === classificacao);
}

function porNome(itens: FaltaListaItem[], termo: string): FaltaListaItem[] {
  const busca = termo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
  if (!busca) return itens;
  return itens.filter((item) =>
    item.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').includes(busca),
  );
}

function legenda(classificacao: string): string {
  if (classificacao === 'injustificada') return 'injustificadas';
  if (classificacao === 'justificada') return 'justificadas';
  if (classificacao === 'suspensao') return 'suspensões';
  return '';
}

function seloDaPessoa(situacao: SituacaoDocumento | undefined) {
  if (!situacao) return '—';
  return <FaltaDocumentoSelo situacao={situacao} />;
}

function rotuloSituacao(pessoa: FaltaPessoaLinha): string {
  return marcaSituacao(pessoa).texto;
}

function tomSituacao(pessoa: FaltaPessoaLinha): BadgeTone {
  return marcaSituacao(pessoa).tom;
}

function marcaSituacao(pessoa: FaltaPessoaLinha) {
  return new SituacaoColaboradorRotulo().exibir(pessoa.situacao, pessoa.avisoAtivo, pessoa.afastamento);
}

function atualizarLista(
  router: { push: (href: string) => void; refresh: () => void },
  inicio: string,
  fim: string,
  datas?: string[],
): void {
  const coberto = new FaltaPeriodoCalculo().cobrir({ inicio, fim }, datas ?? []);
  if (coberto.inicio === inicio && coberto.fim === fim) {
    router.refresh();
    return;
  }
  aplicarPeriodo(router, coberto.inicio, coberto.fim);
}

function aplicarPeriodo(router: { push: (href: string) => void }, inicio: string, fim: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || !/^\d{4}-\d{2}-\d{2}$/.test(fim) || inicio > fim) return;
  router.push(`/pessoas/faltas?inicio=${inicio}&fim=${fim}`);
}
