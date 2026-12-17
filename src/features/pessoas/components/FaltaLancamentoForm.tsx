'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { FaltaCampos } from '@/domain/pessoas/falta-campos';
import type { ClassificacaoFalta } from '@/domain/pessoas/falta-lancamento';
import type { SuspensaoEntrada } from '@/domain/pessoas/suspensao-periodo';
import { BuscaPessoa } from './BuscaPessoa';
import FaltaAnexoCampo from './FaltaAnexoCampo';
import { suspensaoDoFormulario } from './suspensao-formulario';
import { FaltaDataCampo } from './FaltaDataCampo';
import { FaltaJanelaResumoPainel } from './FaltaJanelaResumoPainel';
import { FaltaMedidaCampos } from './FaltaMedidaCampos';
import { SuspensaoAvulsaCampos } from './SuspensaoAvulsaCampos';
import { CLASSIFICACOES } from './falta-opcoes';

type Pessoa = { codigo: string; nome: string };

export type FaltaLancamentoEntrada = {
  datas: string[];
  classificacao: string;
  justificativa: string;
  medida: string;
  suspensao: SuspensaoEntrada;
  arquivo: File | null;
};

type Props = {
  pessoas: Pessoa[];
  pessoaId: string;
  pendente: boolean;
  onPessoa: (id: string) => void;
  onEnviar: (entrada: FaltaLancamentoEntrada) => void | Promise<void>;
};

const campos = new FaltaCampos();

export function FaltaLancamentoForm({ pessoas, pessoaId, pendente, onPessoa, onEnviar }: Props) {
  const [datas, setDatas] = useState<string[]>([]);
  const [classificacao, setClassificacao] = useState<ClassificacaoFalta>('pendente');
  const [arquivo, setArquivo] = useState<File | null>(null);

  const suspensa = classificacao === 'suspensao';

  async function enviar(form: FormData) {
    if (datas.length === 0) return;
    await onEnviar({
      datas,
      classificacao,
      justificativa: String(form.get('justificativa') ?? ''),
      medida: String(form.get('medida') ?? ''),
      suspensao: suspensaoDoFormulario(form),
      arquivo,
    });
  }

  return (
    <form className="flex flex-col gap-3" action={enviar}>
      <BuscaPessoa
        label="Colaborador"
        opcoes={pessoas.map((pessoa) => ({ id: pessoa.codigo, nome: pessoa.nome, detalhe: pessoa.codigo }))}
        value={pessoaId}
        onChange={onPessoa}
      />
      {pessoaId ? <FaltaJanelaResumoPainel codigo={pessoaId} /> : null}
      {suspensa ? <SuspensaoAvulsaCampos onDatas={setDatas} /> : <FaltaDataCampo onDatas={setDatas} />}
      <Select
        name="classificacao"
        label="Classificação"
        options={CLASSIFICACOES}
        value={classificacao}
        onChange={(event) => setClassificacao(event.target.value as ClassificacaoFalta)}
      />
      {campos.mostraJustificativa(classificacao) ? <Input name="justificativa" label="Justificativa" /> : null}
      {campos.mostraMedida(classificacao) ? <FaltaMedidaCampos ultimaFalta={datas[datas.length - 1] ?? ''} /> : null}
      <FaltaAnexoCampo temAnexo={false} arquivoLocal={arquivo} onArquivo={setArquivo} />
      <Button type="submit" size="lg" fullWidth disabled={pendente || !pessoaId || datas.length === 0}>
        {rotuloBotao(pendente, datas.length, suspensa)}
      </Button>
    </form>
  );
}

function rotuloBotao(pendente: boolean, quantidade: number, suspensa: boolean): string {
  if (pendente) return 'Registrando…';
  if (suspensa) return 'Lançar suspensão';
  if (quantidade > 1) return `Lançar ${quantidade.toLocaleString('pt-BR')} faltas`;
  return 'Lançar';
}
