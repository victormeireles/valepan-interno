import { redirect } from 'next/navigation';

type Props = {
  searchParams: Promise<{ aba?: string }>;
};

export default async function ControleMofoRedirect({ searchParams }: Props) {
  const { aba } = await searchParams;
  redirect(aba === 'historico' ? '/controle-lotes?aba=historico' : '/controle-lotes');
}
