import { SERVICE_CATALOG } from '../data/simpatiData';
import { IkmSurveyEntry, ServiceCode } from '../types/simpati';

export function formatTanggalIndonesia(isoString: string): string {
  if (!isoString) return '-';
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return isoString;
  }
}

export function formatWaktuIndonesia(isoString: string): string {
  if (!isoString) return '-';
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoString;
  }
}

export function getServiceInfo(code: ServiceCode) {
  return SERVICE_CATALOG.find((s) => s.code === code) ?? SERVICE_CATALOG[0];
}

export function calculateIkmScore(surveys: IkmSurveyEntry[]): {
  score: number;
  grade: string;
  label: string;
  count: number;
} {
  if (surveys.length === 0) {
    return { score: 0, grade: '-', label: 'Belum Ada Data', count: 0 };
  }
  const total = surveys.reduce((acc, s) => {
    const avg = (s.prosedur + s.kecepatan + s.kompetensi + s.saranaDigital) / 4;
    return acc + avg * 25;
  }, 0);
  const score = Number((total / surveys.length).toFixed(2));

  if (score >= 88.31) {
    return { score, grade: 'A', label: 'Sangat Baik', count: surveys.length };
  }
  if (score >= 76.61) {
    return { score, grade: 'B', label: 'Baik', count: surveys.length };
  }
  if (score >= 65.0) {
    return { score, grade: 'C', label: 'Kurang Baik', count: surveys.length };
  }
  return { score, grade: 'D', label: 'Tidak Baik', count: surveys.length };
}
