import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  QrCode,
  Scale,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { REGULATIONS, SERVICE_CATALOG } from '../data/simpatiData';
import { ServiceApplication, ServiceCode } from '../types/simpati';
import { formatTanggalIndonesia, formatWaktuIndonesia, getServiceInfo } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

interface PublicLandingProps {
  applications: ServiceApplication[];
  onStartApplication: (serviceCode?: ServiceCode) => void;
  onOpenPortal: () => void;
  onViewCertificate: (app: ServiceApplication) => void;
}

export function PublicLanding({
  applications,
  onStartApplication,
  onOpenPortal,
  onViewCertificate,
}: PublicLandingProps) {
  const [trackingQuery, setTrackingQuery] = useState('');
  const [hasSearchedEmpty, setHasSearchedEmpty] = useState(false);
  const [selectedServiceCode, setSelectedServiceCode] = useState<ServiceCode>('PP');
  const [heroImgError, setHeroImgError] = useState(false);

  const normalizedQuery = trackingQuery.trim().toUpperCase();
  const trackedApp = normalizedQuery
    ? applications.find(
        (app) => app.registrationNumber.toUpperCase() === normalizedQuery
      )
    : undefined;

  const activeService = getServiceInfo(selectedServiceCode);

  const handleTrackingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trackingQuery.trim().toUpperCase();
    setTrackingQuery(cleaned);
    setHasSearchedEmpty(!cleaned);
  };

  const getStageIndex = (app: ServiceApplication): number => {
    if (app.status === 'Diterima') return 0;
    if (app.status === 'Verifikasi Administrasi') return 1;
    if (app.status === 'Perbaikan Berkas' || app.status === 'Telaah & Mediasi Substansi') return 2;
    return 3;
  };

  return (
    <div className="space-y-16 pb-16">
      {/* 1. Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="flex flex-col justify-between lg:col-span-7">
              <div className="space-y-5">
                <p className="text-xs font-semibold tracking-wide text-[#1E6091]">
                  Dinas Tenaga Kerja dan Transmigrasi Kabupaten Mesuji
                </p>

                <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-[#0F2942] [text-wrap:balance] sm:text-4xl lg:text-[2.65rem]">
                  SIMPATI-HI — Sistem Informasi dan Administrasi Pelayanan Hubungan Industrial Kabupaten Mesuji
                </h1>

                <p className="max-w-2xl text-base leading-relaxed text-slate-600">
                  Layanan digital terpadu yang cepat, transparan, dan terintegrasi untuk pengesahan Peraturan Perusahaan, pendaftaran PKB, pencatatan PKWT, LKS Bipartit, hingga mediasi perselisihan hubungan industrial di seluruh wilayah Kabupaten Mesuji.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onStartApplication()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1E6091] whitespace-nowrap shrink-0"
                  >
                    <span>Ajukan Layanan Baru</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <a
                    href="#pelacakan-berkas"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#0F2942] transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Search className="h-4 w-4 text-[#1E6091]" aria-hidden="true" />
                    <span>Lacak Status Berkas</span>
                  </a>
                  <button
                    type="button"
                    onClick={onOpenPortal}
                    className="px-3 py-2 text-sm font-semibold text-[#1E6091] underline-offset-4 hover:underline whitespace-nowrap shrink-0"
                  >
                    Riwayat Permohonan Saya
                  </button>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-6 border-t border-slate-200 pt-6">
                <div>
                  <p className="font-mono text-2xl font-bold text-[#0F2942] tabular-nums">5</p>
                  <p className="mt-1 text-xs text-slate-600">Layanan Terintegrasi HI</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-[#0F2942] tabular-nums">7</p>
                  <p className="mt-1 text-xs text-slate-600">Kecamatan Kab. Mesuji</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-[#0F2942] tabular-nums">
                    3–7 Hari
                  </p>
                  <p className="mt-1 text-xs text-slate-600">Standar Waktu Layanan</p>
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#0F2942] lg:col-span-5 min-h-[260px]">
              {!heroImgError ? (
                <img
                  src="/src/assets/images/hero_disnaker_mesuji_1796912893920.jpg"
                  alt="Gedung Pelayanan Disnakertrans dan Kawasan Industri Kabupaten Mesuji"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[260px] flex-col items-center justify-center bg-gradient-to-br from-[#0F2942] to-[#1E6091] p-8 text-center text-white">
                  <Building2 className="mb-3 h-12 w-12 text-[#D97706]" aria-hidden="true" />
                  <p className="font-display text-lg font-bold">Disnakertrans Kabupaten Mesuji</p>
                  <p className="mt-1 text-xs text-slate-200">
                    Komplek Perkantoran Pemda, Brabasan, Tanjung Raya
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F2942]/90 via-[#0F2942]/55 to-transparent p-5 text-white">
                <p className="text-xs font-medium text-amber-300">
                  Pelayanan Publik Tanpa Tatap Muka · Validasi QR Elektronik
                </p>
                <p className="mt-1 text-sm font-semibold">
                  Bidang Hubungan Industrial &amp; Jaminan Sosial Tenaga Kerja
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Real-Time Tracking Box */}
      <section id="pelacakan-berkas" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F2942] sm:text-2xl">
                  Pelacakan Status Berkas Real-Time
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Masukkan nomor registrasi permohonan Anda untuk memantau tahapan verifikasi administrasi hingga penerbitan tanda bukti elektronik.
                </p>
              </div>

              <form onSubmit={handleTrackingSubmit} className="flex gap-2">
                <label htmlFor="tracking-input" className="sr-only">
                  Nomor Registrasi Berkas
                </label>
                <input
                  id="tracking-input"
                  type="text"
                  value={trackingQuery}
                  onChange={(e) => {
                    setTrackingQuery(e.target.value);
                    if (hasSearchedEmpty) setHasSearchedEmpty(false);
                  }}
                  placeholder="Contoh: REG-PP-2026-001"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-[#0F2942] placeholder:text-slate-400 focus:border-[#1E6091] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1E6091] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F2942] whitespace-nowrap shrink-0"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>Lacak</span>
                </button>
              </form>

              {applications.length > 0 ? (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-medium text-slate-500">
                    Nomor registrasi terdaftar saat ini:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {applications.slice(0, 4).map((appItem) => {
                      const reg = appItem.registrationNumber;
                      const selected = normalizedQuery === reg.toUpperCase();
                      return (
                        <button
                          key={appItem.id}
                          type="button"
                          onClick={() => {
                            setTrackingQuery(reg);
                            setHasSearchedEmpty(false);
                          }}
                          className={`rounded-md border px-2.5 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                            selected
                              ? 'border-[#0F2942] bg-[#0F2942] text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#1E6091] hover:text-[#1E6091]'
                          }`}
                        >
                          {reg}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="pt-1 text-xs text-slate-500">
                  Masukkan nomor registrasi yang diterbitkan sistem setelah pengajuan layanan.
                </p>
              )}
            </div>

            <div className="border-t border-slate-200 pt-6 lg:col-span-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              {trackedApp ? (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-[#1E6091]">
                          {trackedApp.registrationNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{getServiceInfo(trackedApp.serviceCode).shortTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>Kec. {trackedApp.kecamatan}</span>
                      </div>
                      <h3 className="mt-1 font-display text-lg font-bold text-[#0F2942]">
                        {trackedApp.companyOrOrgName}
                      </h3>
                      <p className="mt-0.5 text-sm text-slate-600">{trackedApp.summaryNote}</p>
                    </div>
                    <StatusBadge status={trackedApp.status} />
                  </div>

                  {/* 4-Stage Progress Bar */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { label: 'Diterima', index: 0 },
                      { label: 'Verifikasi Administrasi', index: 1 },
                      {
                        label:
                          trackedApp.status === 'Perbaikan Berkas'
                            ? 'Perbaikan Berkas'
                            : 'Telaah & Mediasi Substansi',
                        index: 2,
                      },
                      { label: 'Selesai / Terbit', index: 3 },
                    ].map((step) => {
                      const currentIdx = getStageIndex(trackedApp);
                      const isRevisionStep =
                        step.index === 2 && trackedApp.status === 'Perbaikan Berkas';
                      const isReached =
                        currentIdx >= step.index &&
                        !(trackedApp.status === 'Perbaikan Berkas' && step.index === 3);

                      return (
                        <div
                          key={step.label}
                          className={`rounded-lg border p-3 ${
                            isRevisionStep
                              ? 'border-[#D97706] bg-[#D97706]/10'
                              : isReached
                                ? 'border-[#1E6091]/30 bg-[#1E6091]/5'
                                : 'border-slate-200 bg-slate-50/70'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                              0{step.index + 1}
                            </span>
                            {isReached && (
                              <CheckCircle2
                                className={`h-4 w-4 ${
                                  isRevisionStep ? 'text-[#D97706]' : 'text-[#1E6091]'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <p
                            className={`mt-1.5 text-xs font-semibold ${
                              isRevisionStep
                                ? 'text-[#B45309]'
                                : isReached
                                  ? 'text-[#0F2942]'
                                  : 'text-slate-400'
                            }`}
                          >
                            {step.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Revision Notice if applicable */}
                  {trackedApp.status === 'Perbaikan Berkas' && trackedApp.revisionNote && (
                    <div className="rounded-lg border border-[#D97706]/40 bg-[#D97706]/5 p-4">
                      <p className="text-xs font-semibold text-[#B45309]">
                        Catatan Verifikator untuk Perbaikan Berkas:
                      </p>
                      <p className="mt-1 text-sm text-slate-700">{trackedApp.revisionNote}</p>
                      <button
                        type="button"
                        onClick={onOpenPortal}
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2942] underline underline-offset-4 hover:text-[#1E6091]"
                      >
                        <span>Unggah dokumen perbaikan di Portal Pemohon</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  {/* Chronological Timeline */}
                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-slate-700">
                        Linimasa Proses Berkas
                      </p>
                      {trackedApp.status === 'Selesai / Terbit' && (
                        <button
                          type="button"
                          onClick={() => onViewCertificate(trackedApp)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#0F2942] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E6091] whitespace-nowrap shrink-0"
                        >
                          <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Lihat Tanda Bukti &amp; QR</span>
                        </button>
                      )}
                    </div>
                    <ol className="space-y-3">
                      {trackedApp.timeline.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2.5 last:border-b-0 last:pb-0"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#0F2942]">{item.title}</p>
                            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                              {item.note}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {item.actor}
                              {item.actorNip ? ` · NIP. ${item.actorNip}` : ''}
                            </p>
                          </div>
                          <span className="font-mono text-xs text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                            {formatWaktuIndonesia(item.timestamp)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              ) : normalizedQuery || hasSearchedEmpty ? (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-amber-300 bg-amber-50/40 p-6 text-center">
                  <FileText className="mb-2.5 h-8 w-8 text-[#D97706]" aria-hidden="true" />
                  <p className="max-w-md text-sm font-semibold text-[#0F2942]">
                    Nomor registrasi tidak ditemukan dalam sistem. Pastikan nomor yang Anda masukkan sudah benar.
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500">
                    Jika Anda belum mengajukan layanan, silakan klik tombol Ajukan Layanan Baru.
                  </p>
                </div>
              ) : (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                  <Search className="mb-2.5 h-8 w-8 text-slate-400" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#0F2942]">
                    Siap Melacak Status Permohonan
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-slate-500">
                    Ketikkan nomor registrasi berkas Anda (misalnya REG-PP-2026-001) pada kolom pencarian lalu tekan Lacak.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Katalog 5 Layanan Utama */}
      <section id="katalog-layanan" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F2942] sm:text-3xl">
              Katalog 5 Layanan Utama Hubungan Industrial
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Pilih jenis layanan untuk memeriksa persyaratan dokumen resmi sebelum mengajukan permohonan secara daring.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartApplication(selectedServiceCode)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E6091] whitespace-nowrap shrink-0"
          >
            <span>Ajukan {activeService.shortTitle}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Service List Selector */}
          <div className="space-y-2.5 lg:col-span-5">
            {SERVICE_CATALOG.map((service, index) => {
              const isSelected = service.code === selectedServiceCode;
              return (
                <button
                  key={service.code}
                  type="button"
                  onClick={() => setSelectedServiceCode(service.code)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-[#0F2942] bg-[#0F2942] text-white'
                      : 'border-slate-200 bg-white text-[#0F2942] hover:border-[#1E6091]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          isSelected ? 'text-amber-300' : 'text-[#1E6091]'
                        }`}
                      >
                        0{index + 1}. Layanan {service.code}
                      </span>
                      <h3 className="mt-1 font-display text-base font-bold leading-snug">
                        {service.title}
                      </h3>
                    </div>
                    <span
                      className={`font-mono text-xs whitespace-nowrap shrink-0 tabular-nums ${
                        isSelected ? 'text-slate-200' : 'text-slate-500'
                      }`}
                    >
                      {service.slaDays} Hari Kerja
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Service Requirements Detail */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-[#1E6091]">
                    Modul {activeService.code}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Estimasi Penyelesaian {activeService.slaDays} Hari Kerja</span>
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-[#0F2942]">
                  {activeService.title}
                </h3>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <Clock className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                <span>Bebas Biaya / Rp 0</span>
              </div>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-600">
              {activeService.description}
            </p>

            <div className="mt-6">
              <h4 className="text-sm font-bold text-[#0F2942]">
                Daftar Persyaratan Dokumen (Format PDF)
              </h4>
              <ul className="mt-3 divide-y divide-slate-100 border-y border-slate-200">
                {activeService.requiredDocuments.map((doc, idx) => (
                  <li key={doc} className="flex items-start gap-3 py-3 text-sm text-slate-700">
                    <FileCheck2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#1E6091]"
                      aria-hidden="true"
                    />
                    <span>
                      <span className="font-mono text-xs font-semibold text-slate-400 mr-2 tabular-nums">
                        {idx + 1}.
                      </span>
                      {doc}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 text-[#1E6091] shrink-0" aria-hidden="true" />
                <span>Dasar Hukum: {activeService.legalBasis}</span>
              </div>
              <button
                type="button"
                onClick={() => onStartApplication(activeService.code)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E6091] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F2942] whitespace-nowrap shrink-0"
              >
                <span>Ajukan Layanan Ini</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Informasi Regulasi */}
      <section id="informasi-regulasi" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F2942]">
              Informasi Regulasi / Dasar Hukum Layanan
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Pedoman perundang-undangan utama yang menjadi acuan verifikasi administrasi, telaah substansi, dan mediasi Bidang Hubungan Industrial Kabupaten Mesuji.
            </p>
          </div>
          <Scale className="hidden h-7 w-7 text-[#1E6091] sm:block" aria-hidden="true" />
        </div>

        <div className="space-y-6">
          {REGULATIONS.filter((r) => r.isPrimary).map((primaryReg) => (
            <article
              key={primaryReg.id}
              className="rounded-xl border border-[#1E6091]/35 bg-white p-6 shadow-xs sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-[#B45309]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{primaryReg.subtitle}</span>
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    Acuan Kepatuhan Utama Bidang HI Kab. Mesuji
                  </span>
                </div>
                <span className="font-mono text-xs font-semibold text-[#1E6091]">
                  UU No. 27 Tahun 2026
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h3 className="font-display text-lg font-bold leading-snug text-[#0F2942]">
                    {primaryReg.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {primaryReg.summary}
                  </p>
                  <p className="mt-4 text-xs font-medium text-slate-500">
                    Cakupan: {primaryReg.scope}
                  </p>
                </div>

                {primaryReg.compliancePoints && primaryReg.compliancePoints.length > 0 && (
                  <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 lg:col-span-7">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#0F2942]">
                      Ringkasan Poin Kepatuhan Perlindungan Tenaga Kerja
                    </p>
                    <ul className="mt-3 space-y-2.5">
                      {primaryReg.compliancePoints.map((point) => (
                        <li key={point} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 sm:text-[13px]">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#1E6091]"
                            aria-hidden="true"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </article>
          ))}

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {REGULATIONS.filter((r) => !r.isPrimary).map((reg) => (
              <article
                key={reg.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-[#1E6091]">
                    <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{reg.subtitle}</span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold leading-snug text-[#0F2942]">
                    {reg.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{reg.summary}</p>
                </div>
                <p className="mt-5 border-t border-slate-100 pt-3 text-xs font-medium text-slate-500">
                  Cakupan: {reg.scope}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-semibold text-[#0F2942]">
              Dinas Tenaga Kerja dan Transmigrasi Kabupaten Mesuji
            </p>
            <p className="mt-0.5">
              Komplek Perkantoran Pemerintah Daerah, Desa Brabasan, Kec. Tanjung Raya, Kab. Mesuji, Lampung
            </p>
          </div>
          <p className="tabular-nums">
            SIMPATI-HI · Pelayanan Hubungan Industrial · Data diperbarui {formatTanggalIndonesia(new Date().toISOString())}
          </p>
        </div>
      </footer>
    </div>
  );
}
