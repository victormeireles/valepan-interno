import { describe, expect, it } from 'vitest';
import { PontoEtapaSetor } from './ponto-etapa-setor';
import { PontoPresencaPorEtapa } from './ponto-presenca-por-etapa';
import { PontoRitmoPessoa } from './ponto-ritmo-pessoa';

describe('PontoEtapaSetor', () => {
  it('liga fermentação, forno e embalagem aos setores de RH', () => {
    const mapa = new PontoEtapaSetor();
    expect(mapa.codigo('fermentacao')).toBe('PRO');
    expect(mapa.codigo('forno')).toBe('FOR');
    expect(mapa.porArea('emb').codigo).toBe('EMB');
  });
});

describe('PontoRitmoPessoa', () => {
  const ritmo = new PontoRitmoPessoa();

  it('divide o ritmo de quem está presente', () => {
    expect(ritmo.porHora(120, 8)).toBe(15);
    expect(ritmo.porHora(100, 8)).toBe(12.5);
  });

  it('não inventa ritmo sem gente ou sem produção', () => {
    expect(ritmo.porHora(120, 0)).toBeNull();
    expect(ritmo.porHora(0, 4)).toBeNull();
  });
});

describe('PontoPresencaPorEtapa', () => {
  const forno = { setorCodigo: 'FOR', setorNome: 'Forno', setorOrdem: 1, conferirSaida: false };

  it('conta só o setor da etapa e deixa de fora quem ainda não começou', () => {
    const resumo = new PontoPresencaPorEtapa().resumir(
      [
        { ...forno, situacao: 'presente', esperado: true },
        { ...forno, situacao: 'intervalo', esperado: true },
        { ...forno, situacao: 'atrasado', esperado: true },
        { ...forno, situacao: 'a_iniciar', esperado: false },
        { ...forno, situacao: 'presente', esperado: false, conferirSaida: true },
        { ...forno, setorCodigo: 'EMB', setorNome: 'Embalagem', situacao: 'a_iniciar', esperado: false },
      ],
      null,
    );
    expect(resumo.find((item) => item.etapa === 'forno')).toMatchObject({
      esperados: 3,
      noTurno: 2,
      atrasados: 1,
      intervalo: 1,
      foraDoHorario: 1,
      trabalhando: 1,
    });
    expect(resumo.find((item) => item.etapa === 'embalagem')).toMatchObject({ esperados: 0, atrasados: 0 });
    expect(resumo.find((item) => item.etapa === 'fermentacao')).toMatchObject({ esperados: 0, trabalhando: 0 });
  });
});
