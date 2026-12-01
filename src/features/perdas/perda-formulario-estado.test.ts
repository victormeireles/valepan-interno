import { describe, expect, it } from 'vitest';
import type { ProducaoPerdaRegistro } from '@/data/producao-perda/ProducaoPerdaRepository';
import {
  montarFormDataPerda,
  podeSalvarPerda,
  valoresIniciaisDaPerda,
  type PerdaFormularioValores,
} from './perda-formulario-estado';

const foto = new File(['x'], 'foto.jpg', { type: 'image/jpeg' });

const valoresCompletos: PerdaFormularioValores = {
  data: '2026-12-01',
  turnoId: 'turno-1',
  produto: { id: 'produto-1', nome: 'Pão' },
  quantidade: '3',
  observacao: '',
  foto,
};

const contexto = { etapa: 'forno', editando: false, semTurnos: false, avisoSetor: null } as const;

const perdaExistente: ProducaoPerdaRegistro = {
  id: 'perda-1',
  etapa: 'embalagem',
  data: '2026-11-30',
  turnoId: 'turno-2',
  turnoNome: 'Noite',
  produtoId: null,
  produtoNome: null,
  quantidade: 12.5,
  observacao: 'queda',
  fotoUrl: 'https://exemplo.test/foto.jpg',
  fotoId: 'foto-1',
  fotoUploadedAt: '2026-11-30T10:00:00Z',
  criadoPorNome: null,
  createdAt: '2026-11-30T10:00:00Z',
};

describe('podeSalvarPerda', () => {
  it('libera a criação com tudo preenchido', () => {
    expect(podeSalvarPerda(contexto, valoresCompletos)).toBe(true);
  });

  it('bloqueia a criação sem foto', () => {
    expect(podeSalvarPerda(contexto, { ...valoresCompletos, foto: null })).toBe(false);
  });

  it('bloqueia fora da embalagem sem produto e libera na embalagem', () => {
    const semProduto = { ...valoresCompletos, produto: null };
    expect(podeSalvarPerda(contexto, semProduto)).toBe(false);
    expect(podeSalvarPerda({ ...contexto, etapa: 'embalagem' }, semProduto)).toBe(true);
  });

  it('bloqueia com aviso do setor ou sem turnos', () => {
    expect(podeSalvarPerda({ ...contexto, avisoSetor: 'Setor ausente.' }, valoresCompletos)).toBe(false);
    expect(podeSalvarPerda({ ...contexto, semTurnos: true }, valoresCompletos)).toBe(false);
  });

  it('libera a edição sem foto nova', () => {
    expect(podeSalvarPerda({ ...contexto, editando: true }, { ...valoresCompletos, foto: null })).toBe(true);
  });
});

describe('valoresIniciaisDaPerda', () => {
  it('abre vazio com a data de hoje na criação', () => {
    const valores = valoresIniciaisDaPerda('forno', '2026-12-01', null);
    expect(valores).toMatchObject({ data: '2026-12-01', turnoId: '', quantidade: '', produto: null });
  });

  it('preenche a edição sem unidade na quantidade', () => {
    const valores = valoresIniciaisDaPerda('embalagem', '2026-12-01', perdaExistente);
    expect(valores.quantidade).toBe('12.5'.replace('.', ','));
    expect(valores.turnoId).toBe('turno-2');
    expect(valores.observacao).toBe('queda');
  });
});

describe('montarFormDataPerda', () => {
  const base = { etapa: 'forno', id: null, filtroInicio: '2026-11-25', filtroFim: '2026-12-01' } as const;

  it('inclui todas as chaves e a foto quando há arquivo', () => {
    const formData = montarFormDataPerda({ ...base, valores: valoresCompletos });
    expect(formData.get('etapa')).toBe('forno');
    expect(formData.get('id')).toBe('');
    expect(formData.get('produtoId')).toBe('produto-1');
    expect(formData.get('filtroInicio')).toBe('2026-11-25');
    expect(formData.get('foto')).toBeInstanceOf(File);
  });

  it('omite foto sem arquivo novo e ignora produto na embalagem', () => {
    const formData = montarFormDataPerda({
      ...base,
      etapa: 'embalagem',
      id: 'perda-1',
      valores: { ...valoresCompletos, foto: null },
    });
    expect(formData.has('foto')).toBe(false);
    expect(formData.get('produtoId')).toBe('');
    expect(formData.get('id')).toBe('perda-1');
  });
});
