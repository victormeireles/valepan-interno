import type { IconeClima } from '@/features/controle-mofo/controle-mofo-apresentacao';

const NUVEM =
  'M9.2 18.4h12.2a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8-1.5 3.7 3.7 0 0 0-1.8 9.5z';

export function ControleMofoClimaIcone({ icone, calor }: { icone: IconeClima; calor: boolean }) {
  return (
    <span className="relative grid h-8 w-8 place-items-center">
      {icone === 'sol' ? <Sol /> : null}
      {icone === 'moderada' ? <ChuvaModerada /> : null}
      {icone === 'forte' ? <ChuvaForte /> : null}
      {icone === 'vazio' ? <SemClima /> : null}
      {calor ? <SeloCalor /> : null}
    </span>
  );
}

function Sol() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      {RAIOS.map((grau) => (
        <line
          key={grau}
          x1="16"
          y1="2.4"
          x2="16"
          y2="6"
          stroke="#D97706"
          strokeWidth="2"
          strokeLinecap="round"
          transform={`rotate(${grau} 16 16)`}
        />
      ))}
      <circle cx="16" cy="16" r="5.2" fill="#F59E0B" />
      <circle cx="14.2" cy="14.2" r="2" fill="#FDE68A" />
    </svg>
  );
}

function ChuvaModerada() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <path d={NUVEM} fill="#E7E5E4" stroke="#57534E" strokeWidth="1.2" />
      {GOTAS_MODERADAS.map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="1.25" ry="2.1" fill="#0284C7" />
      ))}
    </svg>
  );
}

function ChuvaForte() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <path d={NUVEM} fill="#A8A29E" stroke="#44403C" strokeWidth="1.2" />
      {TRACOS_FORTES.map(([x, y]) => (
        <line
          key={`${x}-${y}`}
          x1={x}
          y1={y}
          x2={x - 1.6}
          y2={y + 4.2}
          stroke="#075985"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

function SemClima() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <path
        d={NUVEM}
        fill="none"
        stroke="#A8A29E"
        strokeWidth="1.2"
        strokeDasharray="2.2 1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SeloCalor() {
  return (
    <svg viewBox="0 0 12 12" className="absolute -bottom-1 -right-1.5 h-3 w-3" aria-hidden="true">
      <circle cx="6" cy="6" r="5.5" fill="#FEF3C7" stroke="#fff" />
      <path d="M6 2.4v4.3" stroke="#C2410C" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="6" cy="8.5" r="1.45" fill="#EA580C" />
    </svg>
  );
}

const RAIOS = [0, 45, 90, 135, 180, 225, 270, 315];
const GOTAS_MODERADAS: Array<[number, number]> = [[11, 23.2], [16, 24.6], [21, 23.2]];
const TRACOS_FORTES: Array<[number, number]> = [[11, 21.2], [15, 22.4], [19, 21.2], [13, 25.6], [17, 25.6]];
