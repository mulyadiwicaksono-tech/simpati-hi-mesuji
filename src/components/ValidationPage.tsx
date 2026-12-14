import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileCheck2,
  Hash,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { ServiceApplication } from '../types/simpati';
import { formatTanggalIndonesia, formatWaktuIndonesia, getServiceInfo } from '../utils/formatters';

interface ValidationPageProps {
  applications: ServiceApplication[];
  initialQuery: string;
  onSearchQuery: (query: string) => void;
  onBackToApp: () => void;
}

function generateSecurityHash(app: ServiceApplication): string {
  const source = `${app.registrationNumber}|${app.certificateNumber ?? 'DRAFT'}|${
    app.issuedAt ?? app.updatedAt
  }|DISNAKERTRANS-MESUJI`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const part3 = ((h1 ^ h2) >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `TTE-MSJ-${part1}-${part2}-${part3}`;
}

export function ValidationPage({
  applications,
  initialQuery,
  onSearchQuery,
  onBackToApp,
}: ValidationPageProps) {
  const [inputQuery, setInputQuery] = useState(initialQuery);

  useEffect(() => {
    setInputQuery(initialQuery);
  }, [initialQuery]);

  const normalized = initialQuery.trim().toUpperCase();

  const matchedApp = normalized
    ? applications.find((app) => {
        const reg = app.registrationNumber.toUpperCase();
        const cert = (app.certificateNumber ?? '').toUpperCase();
        const token = `TTE-${app.registrationNumber.replace(/^REG-/i, '')}`.toUpperCase();
        const hash = generateSecurityHash(app).toUpperCase();
        return reg === normalized || cert === normalized || token === normalized || hash === normalized;
      }) ?? null
    : null;

  const issuedSamples = applications.filter((app) => app.status === 'Selesai / Terbit');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchQuery(inputQuery.trim());
  };

  const handlePickSample = (regNumber: string) => {
    setInputQuery(regNumber);
    onSearchQuery(regNumber);
  };

  const isIssuedValid = matchedApp?.status === 'Selesai / Terbit';
  const serviceInfo = matchedApp ? getServiceInfo(matchedApp.serviceCode) : null;

  const signerName = matchedApp?.certificateSigner?.fullName ?? 'MULYADI, S.Kep';
  const signerNipRaw = matchedApp?.certificateSigner?.nip ?? '19820910 200501 1 007';
  const signerNipClean = signerNipRaw.replace(/^NIP\.?\s*/i, '').trim();
  const signerTitle =
    matchedApp?.certificateSigner?.authorityType === 'kepala_dinas'
      ? 'KEPALA DINAS TENAGA KERJA DAN TRANSMIGRASI KABUPATEN MESUJI'
      : 'KEPALA BIDANG HUBUNGAN INDUSTRIAL';

  const tokenCode = matchedApp
    ? `TTE-${matchedApp.registrationNumber.replace(/^REG-/i, '')}`
    : '';
  const securityHash = matchedApp ? generateSecurityHash(matchedApp) : '';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F2942]">
      {/* Header Instansi Resmi */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#0F2942]/20 bg-slate-50">
              <svg
                viewBox="0 0 64 64"
                className="h-9 w-9 text-[#0F2942]"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M32 6L52 14V31C52 44.5 43.2 54.4 32 58C20.8 54.4 12 44.5 12 31V14L32 6Z"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  fill="#F8FAFC"
                />
                <path
                  d="M19 32L32 20L45 32L32 44L19 32Z"
                  stroke="#D97706"
                  strokeWidth="2.5"
                />
                <circle cx="32" cy="32" r="4.5" fill="#1E6091" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-bold tracking-wide text-[#1E6091] uppercase">
                Pemerintah Kabupaten Mesuji
              </p>
              <h1 className="font-display text-base font-extrabold text-[#0F2942] sm:text-lg">
                Dinas Tenaga Kerja dan Transmigrasi
              </h1>
              <p className="text-xs text-slate-500">
                Portal Validasi Keaslian Tanda Tangan Elektronik (SIMPATI-HI)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToApp}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F2942] transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4 text-[#1E6091]" aria-hidden="true" />
            <span>Kembali ke Aplikasi SIMPATI-HI</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {/* Kotak Pencarian Manual Token / Nomor Registrasi */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[#1E6091]" aria-hidden="true" />
              <div>
                <h2 className="font-display text-sm font-bold text-[#0F2942] sm:text-base">
                  Verifikasi Token Dokumen / Nomor Registrasi
                </h2>
                <p className="text-xs text-slate-500">
                  Masukkan Nomor Registrasi (<span className="font-mono">REG-...</span>), Nomor Surat, atau Token TTE (<span className="font-mono">TTE-...</span>) untuk memeriksa keaslian surat.
                </p>
              </div>
            </div>
            <span className="font-mono text-xs text-slate-500">Rute: /validasi</span>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Contoh: REG-PP-2026-001 atau TTE-PP-2026-001"
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-4 pl-10 font-mono text-sm text-[#0F2942] placeholder:text-slate-400 focus:border-[#1E6091] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2942] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E6091] whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Verifikasi Dokumen</span>
            </button>
          </form>

          {issuedSamples.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Contoh dokumen terbit:</span>
              {issuedSamples.slice(0, 4).map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handlePickSample(sample.registrationNumber)}
                  className="font-mono font-semibold text-[#1E6091] underline-offset-2 hover:underline"
                >
                  {sample.registrationNumber}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Hasil Validasi */}
        {!normalized ? (
          <section className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <ShieldCheck className="mx-auto h-10 w-10 text-[#1E6091]" aria-hidden="true" />
            <h2 className="mt-3 font-display text-lg font-bold text-[#0F2942]">
              Siap Memverifikasi Keaslian Surat Tanda Bukti
            </h2>
            <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-600">
              Pindai QR Code pada Surat Tanda Bukti Pencatatan / Pengesahan SIMPATI-HI atau masukkan nomor registrasi pada kolom di atas.
            </p>
          </section>
        ) : !matchedApp ? (
          <section className="rounded-xl border border-red-200 bg-red-50/60 p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-white text-red-600">
                <ShieldAlert className="h-7 w-7" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-red-900">
                  DOKUMEN TIDAK DITEMUKAN ATAU TOKEN TIDAK VALID
                </h2>
                <p className="mt-1 text-sm text-red-800">
                  Kode pencarian <span className="font-mono font-semibold">{initialQuery}</span> tidak terdaftar dalam pangkalan data resmi SIMPATI-HI Disnakertrans Kabupaten Mesuji.
                </p>
              </div>
            </div>
          </section>
        ) : !isIssuedValid ? (
          <section className="rounded-xl border border-amber-300 bg-amber-50 p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-white text-[#D97706]">
                <AlertTriangle className="h-7 w-7" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#92400E]">
                  DOKUMEN BELUM DITERBITKAN (STATUS: {matchedApp.status.toUpperCase()})
                </h2>
                <p className="mt-1 text-sm text-[#92400E]">
                  Permohonan dengan nomor registrasi{' '}
                  <span className="font-mono font-semibold">{matchedApp.registrationNumber}</span> atas nama{' '}
                  <strong>{matchedApp.companyOrOrgName}</strong> masih berada pada tahap proses pelayanan dan belum memiliki Tanda Tangan Elektronik final.
                </p>
              </div>
            </div>
          </section>
        ) : (
          <div className="space-y-6">
            {/* Lencana Status Keaslian Besar */}
            <section className="rounded-xl border-2 border-emerald-500 bg-emerald-50 p-6 shadow-xs sm:p-7">
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold tracking-wider text-emerald-800 uppercase">
                    Hasil Verifikasi Sistem SIMPATI-HI
                  </p>
                  <h2 className="mt-0.5 font-display text-lg font-extrabold text-emerald-950 sm:text-2xl">
                    DOKUMEN ASLI &amp; TERVERIFIKASI SECARA ELEKTRONIK
                  </h2>
                  <p className="mt-1 text-sm text-emerald-900">
                    Surat Tanda Bukti ini tercatat sah dalam sistem administrasi Dinas Tenaga Kerja dan Transmigrasi Kabupaten Mesuji.
                  </p>
                </div>
              </div>
            </section>

            {/* Rincian Metadata Dokumen & Informasi TTE */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Rincian Metadata Dokumen */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-3.5">
                  <FileCheck2 className="h-5 w-5 text-[#1E6091]" aria-hidden="true" />
                  <h3 className="font-display text-base font-bold text-[#0F2942]">
                    Rincian Metadata Dokumen
                  </h3>
                </div>

                <dl className="mt-4 divide-y divide-slate-100 text-sm">
                  <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12">
                    <dt className="text-xs font-semibold text-slate-500 sm:col-span-5">
                      Nomor Surat Pengesahan / Pencatatan
                    </dt>
                    <dd className="font-mono font-bold text-[#0F2942] sm:col-span-7">
                      {matchedApp.certificateNumber ?? '-'}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12">
                    <dt className="text-xs font-semibold text-slate-500 sm:col-span-5">
                      Nomor Registrasi Sistem
                    </dt>
                    <dd className="font-mono font-semibold text-[#1E6091] sm:col-span-7">
                      {matchedApp.registrationNumber}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12">
                    <dt className="text-xs font-semibold text-slate-500 sm:col-span-5">
                      Jenis Layanan
                    </dt>
                    <dd className="font-semibold text-[#0F2942] sm:col-span-7">
                      {serviceInfo?.title}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12">
                    <dt className="text-xs font-semibold text-slate-500 sm:col-span-5">
                      Nama Perusahaan / Pemohon
                    </dt>
                    <dd className="text-[#0F2942] sm:col-span-7">
                      <p className="font-semibold">{matchedApp.companyOrOrgName}</p>
                      <p className="text-xs text-slate-600">
                        Penanggung jawab: {matchedApp.applicantName} ({matchedApp.applicantRole})
                      </p>
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12">
                    <dt className="text-xs font-semibold text-slate-500 sm:col-span-5">
                      Wilayah Kecamatan
                    </dt>
                    <dd className="text-slate-800 sm:col-span-7">
                      Kecamatan {matchedApp.kecamatan}, Kabupaten Mesuji
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12">
                    <dt className="text-xs font-semibold text-slate-500 sm:col-span-5">
                      Tanggal Terbit
                    </dt>
                    <dd className="font-medium text-[#0F2942] sm:col-span-7">
                      {formatTanggalIndonesia(matchedApp.issuedAt ?? matchedApp.updatedAt)}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12">
                    <dt className="text-xs font-semibold text-slate-500 sm:col-span-5">
                      Dasar Hukum
                    </dt>
                    <dd className="text-xs leading-relaxed text-slate-700 sm:col-span-7">
                      Undang-Undang Nomor 27 Tahun 2026 tentang Perlindungan Tenaga Kerja
                      {serviceInfo?.legalBasis
                        ? ` · ${serviceInfo.legalBasis.replace(/^UU No\. 27 Tahun 2026[,& ]*\s*/i, '')}`
                        : ''}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Informasi Penanda Tangan Elektronik (TTE) */}
              <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
                <div>
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-3.5">
                    <UserCheck className="h-5 w-5 text-[#1E6091]" aria-hidden="true" />
                    <h3 className="font-display text-base font-bold text-[#0F2942]">
                      Informasi Penanda Tangan Elektronik (TTE)
                    </h3>
                  </div>

                  <div className="mt-4 space-y-4 text-sm">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">Nama Pejabat</p>
                      <p className="mt-0.5 text-base font-bold text-[#0F2942]">{signerName}</p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500">Jabatan</p>
                      <p className="mt-0.5 leading-snug text-slate-800">{signerTitle}</p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500">NIP</p>
                      <p className="mt-0.5 font-mono font-semibold text-[#0F2942] tabular-nums">
                        {signerNipClean}
                      </p>
                    </div>

                    <div className="border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-[#1E6091]" aria-hidden="true" />
                        <span>Stempel Waktu Penandatanganan (Timestamp)</span>
                      </div>
                      <p className="mt-1 font-mono text-xs font-semibold text-[#0F2942] tabular-nums">
                        {formatWaktuIndonesia(matchedApp.issuedAt ?? matchedApp.updatedAt)} WIB
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                        <Hash className="h-3.5 w-3.5 text-[#1E6091]" aria-hidden="true" />
                        <span>Token &amp; Hash Keamanan Unik</span>
                      </div>
                      <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs">
                        <p className="font-semibold text-[#1E6091]">{tokenCode}</p>
                        <p className="mt-1 break-all text-[11px] text-slate-600">{securityHash}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={onBackToApp}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E6091]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Kembali ke Aplikasi SIMPATI-HI</span>
                  </button>
                </div>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
