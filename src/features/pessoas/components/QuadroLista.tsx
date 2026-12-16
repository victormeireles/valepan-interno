'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { CargoOpcao } from '@/domain/pessoas/cargo-opcao';
import type { TurnoOpcao } from '@/app/actions/pessoas-vinculo-actions';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ListRow } from '@/components/ui/ListRow';
import { Toast } from '@/components/ui/Toast';
import { Toolbar } from '@/components/ui/Toolbar';
import { AfastamentoRotulo } from '@/domain/pessoas/afastamento';
import { FeriasQuadro } from '@/domain/pessoas/ferias-quadro';
import { PontoPresencaRotulo } from '@/domain/pessoas/ponto/ponto-presenca-rotulo';
import type { PontoPresencaStatus } from '@/domain/pessoas/ponto/ponto-presenca-motor';
import type { ColaboradorListaItem } from '@/domain/pessoas/colaborador-lista-filtro';
import type { QuadroPessoa, QuadroSetor, QuadroTurno } from '@/domain/pessoas/quadro-agrupamento';
import { QuadroAviso } from '@/domain/pessoas/quadro-aviso';
import type { QuadroNumeros } from '@/domain/pessoas/quadro-montagem';
import { QuadroOcupacao } from '@/domain/pessoas/quadro-ocupacao';
import { QuadroSetoresVisiveis } from '@/domain/pessoas/quadro-setores-visiveis';
import { QuadroTotais, type QuadroTotaisModo } from '@/domain/pessoas/quadro-totais';
import { TurnoRemocao } from '@/domain/pessoas/turno-remocao';
import { FaltaDatasMarca } from './FaltaDatasMarca';
import { MenuPessoa } from './MenuPessoa';
import { SeloFerias } from './SeloFerias';
import { QuadroContagem } from './QuadroContagem';
import { PainelAcao } from './PainelAcao';
import { PessoasAcaoPainel, type AcaoPessoa } from './PessoasAcaoPainel';
import { QuadroSetorCartao } from './QuadroSetorCartao';
import { QuadroSetorEdicaoPainel } from './QuadroSetorEdicaoPainel';
import { QuadroSetorOrdemPainel } from './QuadroSetorOrdemPainel';
import { QuadroSetorPainel } from './QuadroSetorPainel';
import { QuadroTurnoPainel, type EdicaoTurno } from './QuadroTurnoPainel';

const aviso = new QuadroAviso();
const ocupacao = new QuadroOcupacao();

type Props = { setores: QuadroSetor[]; turnos: TurnoOpcao[]; cargos: CargoOpcao[]; podeEditar: boolean };

export function QuadroLista({ setores, turnos, cargos, podeEditar }: Props) {
  const router = useRouter();
  const [turnoCodigo, setTurnoCodigo] = useState<string | null>(null);
  const [acao, setAcao] = useState<AcaoPessoa>(null);
  const [pessoa, setPessoa] = useState<ColaboradorListaItem | null>(null);
  const [edicao, setEdicao] = useState<EdicaoTurno | null>(null);
  const [novoSetor, setNovoSetor] = useState(false);
  const [editarSetores, setEditarSetores] = useState(false);
  const [reordenar, setReordenar] = useState(false);
  const [modoTotais, setModoTotais] = useState<QuadroTotaisModo>('total');
  const [aviso, setAviso] = useState<{ texto: string; ok: boolean } | null>(null);
  const codigos = turnos.map((turno) => turno.codigo);
  const selecionado = useMemo(() => localizarTurno(setores, turnoCodigo), [setores, turnoCodigo]);
  const totais = useMemo(() => new QuadroTotais().geral(setores, modoTotais), [setores, modoTotais]);
  const setoresVisiveis = useMemo(
    () => new QuadroSetoresVisiveis().aplicar(setores, modoTotais),
    [setores, modoTotais],
  );

  function abrir(proxima: AcaoPessoa, alvo: QuadroPessoa, turnoNome: string) {
    setPessoa(paraColaborador(alvo, turnoNome));
    setAcao(proxima);
  }

  function concluir(texto: string, ok: boolean) {
    setAviso({ texto, ok });
    if (ok) router.refresh();
  }

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-4">
      <Toolbar
        title="Quadro"
        sticky={false}
        flush
        resumo="Aprovadas, contratados, a entrar, em aviso e vagas livres"
        actions={
          podeEditar ? (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
              <Button type="button" variant="secondary" size="lg" icon="edit" fullWidth className="sm:w-auto" onClick={() => setEditarSetores(true)}>
                Editar setores
              </Button>
              <Button type="button" variant="secondary" size="lg" icon="swap_vert" fullWidth className="sm:w-auto" onClick={() => setReordenar(true)}>
                Reordenar
              </Button>
              <Button type="button" variant="primary" size="lg" icon="add" fullWidth className="sm:w-auto" onClick={() => setNovoSetor(true)}>
                Novo setor
              </Button>
            </div>
          ) : null
        }
      />
      <QuadroContagem numeros={totais} densidade="geral" modo={modoTotais} onModo={setModoTotais} />
      {setoresVisiveis.map((setor) => (
        <QuadroSetorCartao
          key={setor.setorCodigo || setor.setorNome}
          setor={setor}
          modo={modoTotais}
          podeEditar={podeEditar}
          onNovoTurno={() => setEdicao({ tipo: 'novo', setorNome: setor.setorNome, setorCodigo: setor.setorCodigo, codigos })}
          onEditarTurno={(item) => setEdicao(edicaoDoTurno(setor, item, codigos))}
          onAbrirTurno={setTurnoCodigo}
        />
      ))}
      <PainelAcao
        aberto={selecionado !== null}
        titulo={selecionado ? `${selecionado.setorNome} · ${selecionado.turno.turnoNome}` : ''}
        onFechar={() => {
          if (acao) return;
          setTurnoCodigo(null);
        }}
      >
        {selecionado ? (
          <TurnoDetalhe turno={selecionado.turno} lider={selecionado.lider} podeDefinirLider={podeEditar} onAcao={abrir} />
        ) : null}
      </PainelAcao>
      <QuadroSetorPainel aberto={novoSetor} onFechar={() => setNovoSetor(false)} onConcluir={concluir} />
      <QuadroSetorEdicaoPainel aberto={editarSetores} onFechar={() => setEditarSetores(false)} onConcluir={concluir} />
      <QuadroSetorOrdemPainel
        aberto={reordenar}
        setores={setores}
        onFechar={() => setReordenar(false)}
        onConcluir={concluir}
      />
      <QuadroTurnoPainel edicao={edicao} onFechar={() => setEdicao(null)} onConcluir={concluir} />
      <PessoasAcaoPainel
        acao={acao}
        pessoa={pessoa}
        turnos={turnos}
        cargos={cargos}
        onFechar={() => setAcao(null)}
        onConcluir={concluir}
      />
      {aviso ? (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 z-[60] sm:left-auto sm:right-4 sm:max-w-sm">
          <Toast tone={aviso.ok ? 'success' : 'error'} onClose={() => setAviso(null)}>{aviso.texto}</Toast>
        </div>
      ) : null}
    </div>
  );
}

function edicaoDoTurno(setor: QuadroSetor, item: QuadroTurno, codigos: string[]): EdicaoTurno {
  const remocao = new TurnoRemocao();
  return {
    tipo: 'editar',
    setorNome: setor.setorNome,
    setorCodigo: setor.setorCodigo,
    turno: item,
    codigos,
    vinculados: remocao.ocupadas(item.contratados, item.reservas),
    apoioNomes: remocao.nomesApoio(setor.apoio, item.turnoCodigo),
  };
}

function localizarTurno(setores: QuadroSetor[], codigo: string | null) {
  if (!codigo) return null;
  for (const setor of setores) {
    const turno = setor.turnos.find((item) => item.turnoCodigo === codigo);
    if (turno) return { setorNome: setor.setorNome, lider: setor.liderNome, turno };
  }
  return null;
}

function paraColaborador(alvo: QuadroPessoa, turnoNome: string): ColaboradorListaItem {
  return {
    codigo: alvo.codigo,
    nome: alvo.nome,
    situacao: situacaoDoPapel(alvo.papel),
    afastamento: alvo.afastamento ?? null,
    setorNome: alvo.setorNome,
    turnoNome,
    turnoCodigo: alvo.turnoCodigo,
    liderSetor: alvo.lider,
    avisoAtivo: alvo.avisoAtivo === true,
    ultimoExame: null,
    regime: alvo.regime ?? 'clt',
    cnpj: null,
    razaoSocial: null,
    dataDesligamento: alvo.dataDesligamento ?? null,
    dataAdmissao: null,
    indicacao: null,
    ferias: alvo.ferias ?? null,
  };
}

function situacaoDoPapel(papel: QuadroPessoa['papel']): ColaboradorListaItem['situacao'] {
  if (papel === 'reserva') return 'admissao_prevista';
  if (papel === 'afastado') return 'afastado';
  return 'ativo';
}

function LegendaPessoa({ pessoa }: { pessoa: QuadroPessoa }) {
  return (
    <>
      {pessoa.codigo} · {rotuloPapel(pessoa)}
      <FaltaDatasMarca periodos={pessoa.faltas ?? []} />
    </>
  );
}

function rotuloPapel(pessoa: QuadroPessoa): string {
  const saida = aviso.rotulo(pessoa);
  if (pessoa.papel === 'reserva') return saida ? `${saida} · A entrar` : 'A entrar';
  if (pessoa.papel === 'apoio') return saida ? `${saida} · Apoio` : 'Apoio';
  if (pessoa.papel === 'afastado') {
    const motivo = new AfastamentoRotulo().exibir(pessoa.afastamento);
    return saida ? `${motivo} · ${saida}` : motivo;
  }
  return saida ?? 'Ocupação';
}

function tomPresenca(status: PontoPresencaStatus): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'presente') return 'success';
  if (status === 'intervalo') return 'warning';
  if (status === 'sem_entrada') return 'danger';
  return 'neutral';
}

function colunasPessoa(pessoa: QuadroPessoa) {
  const saida = aviso.rotulo(pessoa);
  const colunas: { value: ReactNode; width: string; align: 'left'; tabular: false }[] = [];
  if (pessoa.ferias) {
    colunas.push({ value: <SeloFerias periodo={pessoa.ferias} />, width: '11rem', align: 'left', tabular: false });
  }
  if (saida) colunas.push({ value: <Badge tone="warning">{saida}</Badge>, width: '7.5rem', align: 'left', tabular: false });
  if (pessoa.presencaStatus) {
    colunas.push({
      value: <Badge tone={tomPresenca(pessoa.presencaStatus)}>{new PontoPresencaRotulo().exibir(pessoa.presencaStatus)}</Badge>,
      width: '7rem',
      align: 'left',
      tabular: false,
    });
  }
  if (pessoa.lider) colunas.push({ value: <Badge tone="accent">Líder</Badge>, width: '4.5rem', align: 'left', tabular: false });
  return colunas;
}

function resumoTurno(numeros: QuadroNumeros): string {
  const partes = [
    `${numeros.livres.toLocaleString('pt-BR')} ${numeros.livres === 1 ? 'vaga livre' : 'vagas livres'}`,
    `${numeros.contratados.toLocaleString('pt-BR')} ${numeros.contratados === 1 ? 'contratado' : 'contratados'}`,
  ];
  const ferias = new FeriasQuadro().resumo(numeros.ferias ?? 0);
  if (ferias) partes.push(ferias);
  if (numeros.avisos > 0) {
    partes.push(`${numeros.avisos.toLocaleString('pt-BR')} em aviso`);
    const apos = ocupacao.segmentos(numeros).livresAposSaidas;
    partes.push(`${apos.toLocaleString('pt-BR')} ${apos === 1 ? 'vaga livre' : 'vagas livres'} após as saídas`);
  }
  return partes.join(' · ');
}

function TurnoDetalhe({
  turno,
  lider,
  podeDefinirLider,
  onAcao,
}: {
  turno: QuadroTurno;
  lider: string | null;
  podeDefinirLider: boolean;
  onAcao: (acao: AcaoPessoa, pessoa: QuadroPessoa, turnoNome: string) => void;
}) {
  const pessoas = [...turno.pessoas, ...turno.apoio].filter((pessoa) => pessoa.papel !== 'afastado');
  const numeros = new QuadroTotais().doTurno(turno, 'total');
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-stone-700">{lider ? `Líder do setor: ${lider}` : 'Sem líder cadastrado'}</p>
      <p className="font-mono text-sm tabular-nums text-stone-600">{resumoTurno(numeros)}</p>
      {pessoas.length === 0 ? (
        <p className="text-sm text-stone-600">Nenhuma pessoa neste turno.</p>
      ) : (
        <ul className="-mx-1 flex flex-col">
          {pessoas.map((pessoa, index) => (
            <li key={pessoa.codigo} className="min-w-0">
              <ListRow
                even={index % 2 === 1}
                title={pessoa.nome}
                subtitleWrap={(pessoa.faltas?.length ?? 0) > 0}
                subtitle={<LegendaPessoa pessoa={pessoa} />}
                columns={colunasPessoa(pessoa)}
                menu={
                  <MenuPessoa
                    item={paraColaborador(pessoa, turno.turnoNome)}
                    definirLider={podeDefinirLider}
                    onAcao={(proxima) => onAcao(proxima, pessoa, turno.turnoNome)}
                  />
                }
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
