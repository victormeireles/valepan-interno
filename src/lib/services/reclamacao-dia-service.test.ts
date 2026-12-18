import { describe, expect, it, vi } from 'vitest';
import { ReclamacaoDiaService } from './reclamacao-dia-service';

const clima = {
  data: '2026-11-30',
  tempMin: 20,
  tempMax: 27,
  chuvaMm: 15.7,
  chuvaRotulo: 'moderada' as const,
  calorForte: false,
};

const pacote = {
  id: 'k1',
  produtoId: 'p1',
  produtoNome: 'HB Brioche 60g',
  dataProducao: '2026-11-30',
  horaEmbalagem: null,
  situacao: 'mofou' as const,
  criadoEm: '2026-11-30T12:00:00Z',
  fotoLancamentoPath: null,
  fotoMofoPath: null,
  observacaoLancamento: 'Fundo com gergelim',
  observacaoMofo: null,
  observacaoEncerramento: null,
  dataMofo: '2026-12-09',
  naoConformidadeTipo: 'mofo' as const,
  mofoLocais: [],
  encerramentoMotivo: null,
};

function montar() {
  const controle = {
    listarPacotesPorDatas: vi.fn().mockResolvedValue([pacote]),
    listarClimaPorDatas: vi.fn().mockResolvedValue([clima]),
    listarContextos: vi.fn().mockResolvedValue([{ data: '2026-11-25', contexto: 'Obra' }]),
  };
  const embalagem = {
    listPorDatas: vi.fn().mockResolvedValue([
      { id: 'e1', data: '2026-11-30', produtoNome: 'HB Brioche 60g', texto: 'Casquinha' },
    ]),
  };
  return { controle, service: new ReclamacaoDiaService(controle, embalagem) };
}

describe('ReclamacaoDiaService', () => {
  it('junta cada fonte no seu dia', async () => {
    const { service } = montar();
    const [dia30, dia25] = await service.listar(
      ['2026-11-30', '2026-11-25', '2026-11-30'],
      '2026-12-18',
    );
    expect(dia30).toMatchObject({ data: '2026-11-30', clima, contexto: null });
    expect(dia30.pacotes[0]).toMatchObject({ dias: 9, observacoes: ['Fundo com gergelim'] });
    expect(dia30.embalagem).toEqual([
      { id: 'e1', produtoNome: 'HB Brioche 60g', texto: 'Casquinha' },
    ]);
    expect(dia25).toEqual({
      data: '2026-11-25',
      clima: null,
      contexto: 'Obra',
      pacotes: [],
      embalagem: [],
    });
  });

  it('não consulta nada sem datas', async () => {
    const { controle, service } = montar();
    expect(await service.listar([])).toEqual([]);
    expect(controle.listarPacotesPorDatas).not.toHaveBeenCalled();
  });
});
