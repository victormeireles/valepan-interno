import { describe, expect, it } from 'vitest';
import {
  validarPerda,
  type PerdaRascunho,
} from './producao-perda-validador';

function criarRascunhoFermentacaoValido(
  sobrescritas: Partial<PerdaRascunho> = {},
): PerdaRascunho {
  return {
    etapa: 'fermentacao',
    data: '2026-05-10',
    hoje: '2026-05-10',
    turnoId: 'turno-prod-1',
    turnosAtivosIds: ['turno-prod-1', 'turno-prod-2'],
    produtoId: 'produto-1',
    produtoAtivo: true,
    quantidadeTexto: '2',
    observacao: '  caiu  ',
    temFoto: true,
    ...sobrescritas,
  };
}

describe('validador do lote de perda de produção', () => {
  it('aceita lote válido de fermentação aparando a observação', () => {
    const resultado = validarPerda(criarRascunhoFermentacaoValido());

    expect(resultado).toEqual({
      ok: true,
      valor: {
        data: '2026-05-10',
        turnoId: 'turno-prod-1',
        produtoId: 'produto-1',
        quantidade: 2,
        observacao: 'caiu',
      },
    });
  });

  it('aceita lote válido de embalagem sem produto com 1,25 kg e observação vazia virando null', () => {
    const resultado = validarPerda({
      etapa: 'embalagem',
      data: '2026-05-09',
      hoje: '2026-05-10',
      turnoId: 'turno-emb-1',
      turnosAtivosIds: ['turno-emb-1'],
      produtoId: null,
      produtoAtivo: null,
      quantidadeTexto: '1,25',
      observacao: '   ',
      temFoto: true,
    });

    expect(resultado).toEqual({
      ok: true,
      valor: {
        data: '2026-05-09',
        turnoId: 'turno-emb-1',
        produtoId: null,
        quantidade: 1.25,
        observacao: null,
      },
    });
  });

  it('rejeita data ausente, malformada, inexistente ou futura', () => {
    const datasInvalidas = [
      '',
      '10/05/2026',
      '2026-5-10',
      '2026-02-31',
      '2026-02-29',
      '2026-05-11',
    ];

    for (const data of datasInvalidas) {
      expect(validarPerda(criarRascunhoFermentacaoValido({ data }))).toEqual({
        ok: false,
        mensagem: 'A data não pode ser futura.',
      });
    }
  });

  it('rejeita turno fora da lista de turnos ativos do setor', () => {
    expect(
      validarPerda(
        criarRascunhoFermentacaoValido({ turnoId: 'turno-outro-setor' }),
      ),
    ).toEqual({
      ok: false,
      mensagem: 'Turno indisponível.',
    });

    expect(
      validarPerda(criarRascunhoFermentacaoValido({ turnoId: '' })),
    ).toEqual({
      ok: false,
      mensagem: 'Turno indisponível.',
    });
  });

  it('rejeita fermentação ou forno sem produto, desconhecido ou inativo', () => {
    expect(
      validarPerda(
        criarRascunhoFermentacaoValido({
          produtoId: null,
          produtoAtivo: null,
        }),
      ),
    ).toEqual({
      ok: false,
      mensagem: 'Escolha um produto ativo.',
    });

    expect(
      validarPerda(
        criarRascunhoFermentacaoValido({
          produtoId: '   ',
          produtoAtivo: true,
        }),
      ),
    ).toEqual({
      ok: false,
      mensagem: 'Escolha um produto ativo.',
    });

    expect(
      validarPerda(
        criarRascunhoFermentacaoValido({
          etapa: 'forno',
          produtoId: 'produto-desconhecido',
          produtoAtivo: null,
        }),
      ),
    ).toEqual({
      ok: false,
      mensagem: 'Escolha um produto ativo.',
    });

    expect(
      validarPerda(
        criarRascunhoFermentacaoValido({
          etapa: 'forno',
          produtoId: 'produto-inativo',
          produtoAtivo: false,
        }),
      ),
    ).toEqual({
      ok: false,
      mensagem: 'Escolha um produto ativo.',
    });
  });

  it('rejeita embalagem com produto preenchido', () => {
    expect(
      validarPerda({
        etapa: 'embalagem',
        data: '2026-05-10',
        hoje: '2026-05-10',
        turnoId: 'turno-emb-1',
        turnosAtivosIds: ['turno-emb-1'],
        produtoId: 'produto-1',
        produtoAtivo: true,
        quantidadeTexto: '1,25',
        observacao: '',
        temFoto: true,
      }),
    ).toEqual({
      ok: false,
      mensagem: 'Embalagem não leva produto.',
    });
  });

  it('rejeita quantidade inválida', () => {
    expect(
      validarPerda(criarRascunhoFermentacaoValido({ quantidadeTexto: '0' })),
    ).toEqual({
      ok: false,
      mensagem: 'Informe a quantidade.',
    });

    expect(
      validarPerda(criarRascunhoFermentacaoValido({ quantidadeTexto: '1,5' })),
    ).toEqual({
      ok: false,
      mensagem: 'Informe a quantidade.',
    });

    expect(
      validarPerda({
        etapa: 'embalagem',
        data: '2026-05-10',
        hoje: '2026-05-10',
        turnoId: 'turno-emb-1',
        turnosAtivosIds: ['turno-emb-1'],
        produtoId: '',
        produtoAtivo: null,
        quantidadeTexto: '1,2345',
        observacao: '',
        temFoto: true,
      }),
    ).toEqual({
      ok: false,
      mensagem: 'Informe a quantidade.',
    });
  });

  it('rejeita observação com mais de 500 caracteres depois do trim', () => {
    expect(
      validarPerda(
        criarRascunhoFermentacaoValido({ observacao: 'a'.repeat(501) }),
      ),
    ).toEqual({
      ok: false,
      mensagem: 'A observação passa de 500 caracteres.',
    });

    const resultadoNoLimiteComEspacos = validarPerda(
      criarRascunhoFermentacaoValido({
        observacao: `  ${'a'.repeat(500)}  `,
      }),
    );
    expect(resultadoNoLimiteComEspacos.ok).toBe(true);
  });

  it('rejeita lote sem foto', () => {
    expect(
      validarPerda(criarRascunhoFermentacaoValido({ temFoto: false })),
    ).toEqual({
      ok: false,
      mensagem: 'A foto é obrigatória.',
    });
  });

  it('retorna a primeira falha na ordem definida quando múltiplos erros ocorrem', () => {
    const tudoInvalido: PerdaRascunho = {
      etapa: 'forno',
      data: '2026-05-11',
      hoje: '2026-05-10',
      turnoId: 'turno-invalido',
      turnosAtivosIds: ['turno-forno-1'],
      produtoId: null,
      produtoAtivo: false,
      quantidadeTexto: '',
      observacao: 'x'.repeat(501),
      temFoto: false,
    };

    expect(validarPerda(tudoInvalido)).toEqual({
      ok: false,
      mensagem: 'A data não pode ser futura.',
    });

    const comDataValida = { ...tudoInvalido, data: '2026-05-10' };
    expect(validarPerda(comDataValida)).toEqual({
      ok: false,
      mensagem: 'Turno indisponível.',
    });

    const comTurnoValido = { ...comDataValida, turnoId: 'turno-forno-1' };
    expect(validarPerda(comTurnoValido)).toEqual({
      ok: false,
      mensagem: 'Escolha um produto ativo.',
    });

    const embalagemComProduto = {
      ...comTurnoValido,
      etapa: 'embalagem' as const,
      produtoId: 'produto-1',
    };
    expect(validarPerda(embalagemComProduto)).toEqual({
      ok: false,
      mensagem: 'Embalagem não leva produto.',
    });

    const comProdutoValido = {
      ...comTurnoValido,
      produtoId: 'produto-1',
      produtoAtivo: true,
    };
    expect(validarPerda(comProdutoValido)).toEqual({
      ok: false,
      mensagem: 'Informe a quantidade.',
    });

    const comQuantidadeValida = { ...comProdutoValido, quantidadeTexto: '3' };
    expect(validarPerda(comQuantidadeValida)).toEqual({
      ok: false,
      mensagem: 'A observação passa de 500 caracteres.',
    });

    const comObservacaoValida = { ...comQuantidadeValida, observacao: 'ok' };
    expect(validarPerda(comObservacaoValida)).toEqual({
      ok: false,
      mensagem: 'A foto é obrigatória.',
    });
  });
});
