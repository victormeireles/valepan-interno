import { redirect } from 'next/navigation';

type Props = {
  searchParams: Promise<{ aba?: string }>;
};

function destinoDaAba(aba: string | undefined): string {
  if (aba === 'historico' || aba === 'nao-conforme') return '/controle-lotes?aba=nao-conforme';
  if (aba === 'encerrados') return '/controle-lotes?aba=encerrados';
  return '/controle-lotes';
}

export default async function ControleMofoRedirect({ searchParams }: Props) {
  const { aba } = await searchParams;
  redirect(destinoDaAba(aba));
}
