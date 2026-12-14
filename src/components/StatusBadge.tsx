import { AlertTriangle, CheckCircle2, Clock, FileSearch, Scale } from 'lucide-react';
import { ApplicationStatus } from '../types/simpati';

interface StatusBadgeProps {
  status: ApplicationStatus;
  compact?: boolean;
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const config: Record<
    ApplicationStatus,
    { bg: string; text: string; border: string; Icon: typeof Clock; label: string }
  > = {
    Diterima: {
      bg: 'bg-slate-100',
      text: 'text-[#0F2942]',
      border: 'border-slate-300',
      Icon: Clock,
      label: 'Diterima',
    },
    'Verifikasi Administrasi': {
      bg: 'bg-[#1E6091]/10',
      text: 'text-[#1E6091]',
      border: 'border-[#1E6091]/25',
      Icon: FileSearch,
      label: compact ? 'Verifikasi' : 'Verifikasi Administrasi',
    },
    'Perbaikan Berkas': {
      bg: 'bg-[#D97706]/10',
      text: 'text-[#B45309]',
      border: 'border-[#D97706]/35',
      Icon: AlertTriangle,
      label: 'Perbaikan Berkas',
    },
    'Telaah & Mediasi Substansi': {
      bg: 'bg-indigo-50',
      text: 'text-indigo-800',
      border: 'border-indigo-200',
      Icon: Scale,
      label: compact ? 'Telaah Substansi' : 'Telaah & Mediasi Substansi',
    },
    'Selesai / Terbit': {
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-200',
      Icon: CheckCircle2,
      label: 'Selesai / Terbit',
    },
  };

  const { bg, text, border, Icon, label } = config[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${bg} ${text} ${border}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
