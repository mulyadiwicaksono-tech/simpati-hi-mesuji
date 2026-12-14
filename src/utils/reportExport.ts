import { ServiceApplication, ServiceCode } from '../types/simpati';
import { formatTanggalIndonesia, getServiceInfo } from './formatters';

export const MONTH_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: 'Semua Bulan (Januari–Desember)' },
  { value: 1, label: 'Januari' },
  { value: 2, label: 'Februari' },
  { value: 3, label: 'Maret' },
  { value: 4, label: 'April' },
  { value: 5, label: 'Mei' },
  { value: 6, label: 'Juni' },
  { value: 7, label: 'Juli' },
  { value: 8, label: 'Agustus' },
  { value: 9, label: 'September' },
  { value: 10, label: 'Oktober' },
  { value: 11, label: 'November' },
  { value: 12, label: 'Desember' },
];

export interface RecapRow {
  no: number;
  registrationNumber: string;
  submittedDate: string;
  issuedDate: string;
  serviceTitle: string;
  companyOrApplicant: string;
  kecamatan: string;
  workerCount: number;
  status: string;
  certificateNumber: string;
  verifierAdmin: string;
  mediatorHi: string;
}

export interface RecapReportData {
  rows: RecapRow[];
  totalCount: number;
  completedCount: number;
  averageDaysLabel: string;
  periodLabel: string;
  serviceLabel: string;
}

function cleanActorName(rawActor: string): string {
  return rawActor.replace(/\s*\([^)]*\)\s*$/, '').trim();
}

function formatOfficerWithNip(name: string, nip?: string): string {
  const cleanName = name.trim();
  const cleanNip = nip?.replace(/^NIP\.?\s*/i, '').trim();
  if (!cleanName) return '-';
  return cleanNip ? `${cleanName} (NIP. ${cleanNip})` : cleanName;
}

function extractOfficers(app: ServiceApplication): { verifierAdmin: string; mediatorHi: string } {
  const adminStep = [...app.timeline]
    .reverse()
    .find(
      (step) =>
        step.status === 'Verifikasi Administrasi' ||
        step.status === 'Perbaikan Berkas' ||
        step.title.toLowerCase().includes('verifikasi')
    );

  const mediatorStep = [...app.timeline]
    .reverse()
    .find(
      (step) =>
        step.status === 'Selesai / Terbit' ||
        (step.status === 'Telaah & Mediasi Substansi' &&
          step.title !== 'Lolos Verifikasi & Diteruskan ke Mediator HI')
    );

  const verifierAdmin =
    adminStep && !adminStep.actor.includes('Sistem') && !adminStep.actor.includes('Pemohon')
      ? formatOfficerWithNip(cleanActorName(adminStep.actor), adminStep.actorNip ?? app.verifierNip)
      : app.verifierName
        ? formatOfficerWithNip(app.verifierName, app.verifierNip)
        : '-';

  let mediatorHi = '-';
  if (app.status === 'Telaah & Mediasi Substansi' || app.status === 'Selesai / Terbit') {
    if (mediatorStep && mediatorStep.actor && !mediatorStep.actor.includes('Sistem')) {
      mediatorHi = formatOfficerWithNip(
        cleanActorName(mediatorStep.actor),
        mediatorStep.actorNip ?? app.verifierNip
      );
    } else if (app.status === 'Selesai / Terbit' && app.certificateSigner?.fullName) {
      mediatorHi = formatOfficerWithNip(
        app.certificateSigner.fullName,
        app.certificateSigner.nip
      );
    } else if (app.verifierName) {
      mediatorHi = formatOfficerWithNip(app.verifierName, app.verifierNip);
    }
  }

  return { verifierAdmin, mediatorHi };
}

function matchesPeriod(isoDate: string | undefined, month: number, year: number): boolean {
  if (!isoDate) return false;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return false;
  const matchesYear = parsed.getFullYear() === year;
  if (!matchesYear) return false;
  if (month === 0) return true;
  return parsed.getMonth() + 1 === month;
}

export function buildMonthlyRecapData(
  applications: ServiceApplication[],
  month: number,
  year: number,
  serviceFilter: 'SEMUA' | ServiceCode
): RecapReportData {
  const filtered = applications.filter((app) => {
    const inPeriod =
      matchesPeriod(app.submittedAt, month, year) || matchesPeriod(app.issuedAt, month, year);
    const matchesService = serviceFilter === 'SEMUA' || app.serviceCode === serviceFilter;
    return inPeriod && matchesService;
  });

  const rows: RecapRow[] = filtered.map((app, index) => {
    const officers = extractOfficers(app);
    return {
      no: index + 1,
      registrationNumber: app.registrationNumber,
      submittedDate: formatTanggalIndonesia(app.submittedAt),
      issuedDate: app.issuedAt ? formatTanggalIndonesia(app.issuedAt) : '-',
      serviceTitle: getServiceInfo(app.serviceCode).shortTitle,
      companyOrApplicant: `${app.companyOrOrgName} (${app.applicantName})`,
      kecamatan: app.kecamatan,
      workerCount: app.workerCount,
      status: app.status,
      certificateNumber: app.certificateNumber ?? '-',
      verifierAdmin: officers.verifierAdmin,
      mediatorHi: officers.mediatorHi,
    };
  });

  const completedApps = filtered.filter((a) => a.status === 'Selesai / Terbit' && a.issuedAt);
  let averageDaysLabel = '-';
  if (completedApps.length > 0) {
    const totalDays = completedApps.reduce((sum, app) => {
      const start = new Date(app.submittedAt).getTime();
      const end = new Date(app.issuedAt as string).getTime();
      const diffDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
      return sum + diffDays;
    }, 0);
    const avg = (totalDays / completedApps.length).toFixed(1).replace('.', ',');
    averageDaysLabel = `${avg} hari kerja`;
  }

  const monthObj = MONTH_OPTIONS.find((m) => m.value === month);
  const periodLabel =
    month === 0 ? `Tahun ${year} (Semua Bulan)` : `${monthObj?.label ?? ''} ${year}`;
  const serviceLabel =
    serviceFilter === 'SEMUA' ? 'Semua Layanan' : getServiceInfo(serviceFilter).title;

  return {
    rows,
    totalCount: filtered.length,
    completedCount: completedApps.length,
    averageDaysLabel,
    periodLabel,
    serviceLabel,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadMonthlyRecapCsv(
  report: RecapReportData,
  month: number,
  year: number,
  serviceFilter: 'SEMUA' | ServiceCode
): void {
  const lines: string[][] = [
    [
      'LAPORAN REKAPITULASI PELAYANAN HUBUNGAN INDUSTRIAL (SIMPATI-HI) - DISNAKERTRANS KABUPATEN MESUJI',
    ],
    [`Periode: ${report.periodLabel}`, `Jenis Layanan: ${report.serviceLabel}`],
    [],
    [
      'No',
      'Nomor Registrasi',
      'Tanggal Pengajuan',
      'Tanggal Terbit',
      'Jenis Layanan',
      'Nama Perusahaan / Pemohon',
      'Kecamatan',
      'Jumlah Tenaga Kerja',
      'Status Akhir',
      'Nomor Surat Pengesahan',
      'Verifikator Administrasi',
      'Mediator HI',
    ],
    ...report.rows.map((row) => [
      String(row.no),
      row.registrationNumber,
      row.submittedDate,
      row.issuedDate,
      row.serviceTitle,
      row.companyOrApplicant,
      row.kecamatan,
      String(row.workerCount),
      row.status,
      row.certificateNumber,
      row.verifierAdmin,
      row.mediatorHi,
    ]),
    [],
    ['RINGKASAN REKAPITULASI'],
    ['Total Permohonan', String(report.totalCount)],
    ['Total Selesai / Terbit', String(report.completedCount)],
    ['Rata-rata Waktu Penyelesaian', report.averageDaysLabel],
  ];

  const csvContent = lines.map((cols) => cols.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const monthSuffix = month === 0 ? 'Semua-Bulan' : String(month).padStart(2, '0');
  const serviceSuffix = serviceFilter === 'SEMUA' ? 'Semua-Layanan' : serviceFilter;
  const filename = `Rekapitulasi-SIMPATI-HI-Mesuji-${year}-${monthSuffix}-${serviceSuffix}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
