import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Database,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FolderOpen,
  Image as ImageIcon,
  MapPin,
  PenTool,
  Save,
  Scale,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  KECAMATAN_LIST,
  SERVICE_CATALOG,
} from '../data/simpatiData';
import {
  IkmSurveyEntry,
  ServiceApplication,
  ServiceCode,
  SignerAuthorityType,
  SignerSpecimenProfile,
} from '../types/simpati';
import { calculateIkmScore, formatTanggalIndonesia, getServiceInfo } from '../utils/formatters';
import { readSignatureImageFile } from '../utils/imageUpload';
import {
  buildMonthlyRecapData,
  downloadMonthlyRecapCsv,
  MONTH_OPTIONS,
} from '../utils/reportExport';
import { StatusBadge } from './StatusBadge';

interface ExecutiveDashboardProps {
  applications: ServiceApplication[];
  ikmSurveys: IkmSurveyEntry[];
  signerProfiles: Record<SignerAuthorityType, SignerSpecimenProfile>;
  onUpdateSignerProfile: (
    authorityType: SignerAuthorityType,
    patch: Partial<Omit<SignerSpecimenProfile, 'id' | 'authorityType'>>
  ) => void;
  onSubmitIkm: (entry: Omit<IkmSurveyEntry, 'id' | 'submittedAt'>) => void;
  onClearAllTransactions: () => void;
  onLoadDemoData: () => void;
}

export function ExecutiveDashboard({
  applications,
  ikmSurveys,
  signerProfiles,
  onUpdateSignerProfile,
  onSubmitIkm,
  onClearAllTransactions,
  onLoadDemoData,
}: ExecutiveDashboardProps) {
  const [activeTab, setActiveTab] = useState<'ringkasan' | 'spesimen'>('ringkasan');
  const [specimenFeedback, setSpecimenFeedback] = useState<Record<string, string>>({});
  const [specimenError, setSpecimenError] = useState<Record<string, string>>({});
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [systemDataNotice, setSystemDataNotice] = useState('');

  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(currentDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedServiceFilter, setSelectedServiceFilter] = useState<'SEMUA' | ServiceCode>('SEMUA');
  const [exportNotice, setExportNotice] = useState('');

  const [simName, setSimName] = useState('');
  const [simService, setSimService] = useState<ServiceCode>('PP');
  const [simProsedur, setSimProsedur] = useState(4);
  const [simKecepatan, setSimKecepatan] = useState(4);
  const [simKompetensi, setSimKompetensi] = useState(4);
  const [simSarana, setSimSarana] = useState(4);
  const [simComment, setSimComment] = useState('');

  const availableYears = Array.from(
    new Set([2026, ...applications.map((a) => new Date(a.submittedAt).getFullYear())])
  )
    .filter((y) => !Number.isNaN(y))
    .sort((a, b) => b - a);

  const recapReport = buildMonthlyRecapData(
    applications,
    selectedMonth,
    selectedYear,
    selectedServiceFilter
  );

  const handleDownloadCsv = () => {
    downloadMonthlyRecapCsv(recapReport, selectedMonth, selectedYear, selectedServiceFilter);
    setExportNotice(
      `Laporan rekapitulasi periode ${recapReport.periodLabel} (${recapReport.totalCount} baris data) berhasil diunduh dalam format .CSV.`
    );
    setTimeout(() => setExportNotice(''), 4000);
  };

  const totalApplications = applications.length;
  const completedApps = applications.filter((a) => a.status === 'Selesai / Terbit');
  const revisionAppsCount = applications.filter((a) => a.status === 'Perbaikan Berkas').length;
  const inProgressAppsCount = applications.filter(
    (a) =>
      a.status === 'Diterima' ||
      a.status === 'Verifikasi Administrasi' ||
      a.status === 'Telaah & Mediasi Substansi'
  ).length;
  const onTimeCount = applications.filter((a) => a.onTimeSla).length;
  const onTimePercent =
    totalApplications > 0 ? ((onTimeCount / totalApplications) * 100).toFixed(1) : '0.0';

  // Unique companies registered via PP/PKB in actual applications (0 when empty)
  const mandatoryReportCompanies = new Set(
    applications
      .filter((a) => a.serviceCode === 'PP' || a.serviceCode === 'PKB')
      .map((a) => a.companyOrOrgName.trim().toLowerCase())
      .filter(Boolean)
  ).size;

  const totalDisputes = applications.filter((a) => a.serviceCode === 'MEDIASI').length;
  const resolvedDisputes = applications.filter(
    (a) => a.serviceCode === 'MEDIASI' && a.status === 'Selesai / Terbit'
  ).length;

  // Bar Chart data by 5 service categories
  const categoryStats = SERVICE_CATALOG.map((srv) => {
    const items = applications.filter((a) => a.serviceCode === srv.code);
    const done = items.filter((a) => a.status === 'Selesai / Terbit').length;
    return {
      code: srv.code,
      label: srv.shortTitle,
      total: items.length,
      done,
      inProgress: items.length - done,
    };
  });
  const maxCategoryCount = Math.max(1, ...categoryStats.map((c) => c.total));

  // District (Kecamatan) Recap computed dynamically from actual applications (0 when empty)
  const kecamatanStats = KECAMATAN_LIST.map((kec) => {
    const appsInKec = applications.filter((a) => a.kecamatan === kec);
    const uniqueCompanies = new Set(
      appsInKec.map((a) => a.companyOrOrgName.trim().toLowerCase()).filter(Boolean)
    ).size;
    const pkwtWorkers = appsInKec
      .filter((a) => a.serviceCode === 'PKWT')
      .reduce((acc, a) => acc + a.workerCount, 0);
    const totalWorkersCovered = appsInKec.reduce((acc, a) => acc + a.workerCount, 0);
    return {
      kecamatan: kec,
      perusahaanTerdata: uniqueCompanies,
      berkasMasuk: appsInKec.length,
      pekerjaPkwt: pkwtWorkers,
      totalPekerja: totalWorkersCovered,
    };
  });
  const maxKecCompany = Math.max(1, ...kecamatanStats.map((k) => k.perusahaanTerdata));

  // Real-time IKM calculation
  const ikmSummary = calculateIkmScore(ikmSurveys);
  const avgElement = (key: 'prosedur' | 'kecepatan' | 'kompetensi' | 'saranaDigital') => {
    if (ikmSurveys.length === 0) return '0.0';
    const avg =
      ikmSurveys.reduce((acc, s) => acc + s[key] * 25, 0) / ikmSurveys.length;
    return avg.toFixed(1);
  };

  const handleSimulateSurvey = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitIkm({
      respondentName: simName.trim() || 'Perwakilan Perusahaan Kab. Mesuji',
      serviceCode: simService,
      prosedur: simProsedur,
      kecepatan: simKecepatan,
      kompetensi: simKompetensi,
      saranaDigital: simSarana,
      comment:
        simComment.trim() || 'Simulasi respons kepuasan masyarakat terhadap layanan SIMPATI-HI.',
    });
    setSimName('');
    setSimComment('');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold text-[#1E6091]">
            Kepala Bidang Hubungan Industrial / Kepala Dinas Tenaga Kerja &amp; Transmigrasi Kab. Mesuji
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0F2942] sm:text-3xl">
            Dasbor Eksekutif Pelayanan Hubungan Industrial
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('ringkasan')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'ringkasan'
                  ? 'bg-[#0F2942] text-white'
                  : 'text-slate-600 hover:text-[#0F2942]'
              }`}
            >
              Ringkasan &amp; Laporan Bulanan
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('spesimen')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'spesimen'
                  ? 'bg-[#0F2942] text-white'
                  : 'text-slate-600 hover:text-[#0F2942]'
              }`}
            >
              <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pengaturan Spesimen Tanda Tangan</span>
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'spesimen' ? (
        <section className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2942]">
                  Pengaturan Spesimen Tanda Tangan &amp; Stempel Dinas
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Unggah gambar tanda tangan beserta cap/stempel dinas (PNG transparan atau JPG) untuk masing-masing pejabat. Spesimen yang tersimpan otomatis dimuat saat penerbitan Surat Tanda Bukti Pencatatan / Pengesahan.
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500">
                Tersimpan Otomatis (LocalStorage)
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {(['an_kepala_dinas', 'kepala_dinas'] as SignerAuthorityType[]).map((authType) => {
                const profile = signerProfiles[authType];
                const feedbackMsg = specimenFeedback[authType];
                const errorMsg = specimenError[authType];

                const handleUploadSpecimen = async (e: React.ChangeEvent<HTMLInputElement>) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setSpecimenError((prev) => ({ ...prev, [authType]: '' }));
                  try {
                    const dataUrl = await readSignatureImageFile(file);
                    onUpdateSignerProfile(authType, { signatureImageDataUrl: dataUrl });
                    setSpecimenFeedback((prev) => ({
                      ...prev,
                      [authType]: `Spesimen tanda tangan & stempel "${file.name}" berhasil disimpan ke profil ${profile.fullName}.`,
                    }));
                    setTimeout(
                      () => setSpecimenFeedback((prev) => ({ ...prev, [authType]: '' })),
                      3500
                    );
                  } catch (err) {
                    setSpecimenError((prev) => ({
                      ...prev,
                      [authType]:
                        err instanceof Error ? err.message : 'Gagal mengunggah gambar spesimen.',
                    }));
                  }
                  e.target.value = '';
                };

                return (
                  <article
                    key={authType}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-5"
                  >
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-3">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wide text-[#1E6091]">
                            {authType === 'an_kepala_dinas'
                              ? 'Opsi 1 · a.n. Kepala Dinas (Kabid HI)'
                              : 'Opsi 2 · Langsung Kepala Dinas'}
                          </span>
                          <h3 className="mt-0.5 font-display text-base font-bold text-[#0F2942]">
                            {profile.fullName}
                          </h3>
                          <p className="font-mono text-xs text-slate-600 tabular-nums">
                            NIP {profile.nip.replace(/^NIP\.?\s*/i, '')}
                          </p>
                        </div>
                        <span
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                            profile.signatureImageDataUrl
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-slate-300 bg-white text-slate-600'
                          }`}
                        >
                          {profile.signatureImageDataUrl
                            ? 'Spesimen Tersimpan'
                            : 'Belum Ada Gambar'}
                        </span>
                      </div>

                      {feedbackMsg && (
                        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
                          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                          <span>{feedbackMsg}</span>
                        </div>
                      )}

                      {errorMsg && (
                        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                          {errorMsg}
                        </div>
                      )}

                      {/* Editable Official Identity */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700">
                            Nama Lengkap &amp; Gelar
                          </label>
                          <input
                            type="text"
                            value={profile.fullName}
                            onChange={(e) =>
                              onUpdateSignerProfile(authType, { fullName: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700">
                            NIP
                          </label>
                          <input
                            type="text"
                            value={profile.nip}
                            onChange={(e) =>
                              onUpdateSignerProfile(authType, { nip: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700">
                            Pangkat / Golongan
                          </label>
                          <input
                            type="text"
                            value={profile.rank}
                            onChange={(e) =>
                              onUpdateSignerProfile(authType, { rank: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700">
                            Skala Ukuran Default ({profile.signatureImageScale}%)
                          </label>
                          <input
                            type="range"
                            min={60}
                            max={140}
                            step={5}
                            value={profile.signatureImageScale}
                            onChange={(e) =>
                              onUpdateSignerProfile(authType, {
                                signatureImageScale: Number(e.target.value),
                              })
                            }
                            className="mt-2.5 w-full accent-[#0F2942]"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-700">
                            Susunan Baris Jabatan
                          </label>
                          <textarea
                            rows={authType === 'an_kepala_dinas' ? 3 : 2}
                            value={profile.positionLines.join('\n')}
                            onChange={(e) =>
                              onUpdateSignerProfile(authType, {
                                positionLines: e.target.value.split('\n'),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Specimen Upload & Simulated Paper Preview */}
                      <div className="rounded-lg border border-slate-200 bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0F2942]">
                            Pratinjau Spesimen pada Kertas Surat
                          </span>
                          <div className="flex items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0F2942] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E6091]">
                              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {profile.signatureImageDataUrl
                                  ? 'Ganti Gambar'
                                  : 'Upload PNG/JPG'}
                              </span>
                              <input
                                type="file"
                                accept="image/png, image/jpeg"
                                onChange={handleUploadSpecimen}
                                className="hidden"
                              />
                            </label>
                            {profile.signatureImageDataUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateSignerProfile(authType, {
                                    signatureImageDataUrl: undefined,
                                  });
                                  setSpecimenFeedback((prev) => ({
                                    ...prev,
                                    [authType]: 'Gambar spesimen dihapus dari profil.',
                                  }));
                                  setTimeout(
                                    () =>
                                      setSpecimenFeedback((prev) => ({ ...prev, [authType]: '' })),
                                    2500
                                  );
                                }}
                                className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Hapus</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 rounded-lg border border-dashed border-slate-300 bg-white p-4 text-left text-xs text-[#0F2942]">
                          <p className="text-slate-600">Mesuji, {formatTanggalIndonesia(new Date().toISOString())}</p>
                          <div className="mt-0.5 font-semibold leading-snug">
                            {profile.positionLines
                              .map((l) => l.trim())
                              .filter(Boolean)
                              .map((line, i, arr) => (
                                <p key={`${line}-${i}`}>
                                  {line}
                                  {i === arr.length - 1 && !line.endsWith(',') ? ',' : ''}
                                </p>
                              ))}
                          </div>
                          <div className="my-3 flex min-h-[76px] items-center justify-start">
                            {profile.signatureImageDataUrl ? (
                              <img
                                src={profile.signatureImageDataUrl}
                                alt={`Spesimen ${profile.fullName}`}
                                style={{
                                  height: `${Math.round(72 * (profile.signatureImageScale / 100))}px`,
                                  mixBlendMode: 'multiply',
                                }}
                                className="w-auto max-w-full object-contain"
                              />
                            ) : (
                              <div className="flex items-center gap-2 text-slate-400">
                                <ImageIcon className="h-5 w-5" aria-hidden="true" />
                                <span>
                                  Belum ada gambar tanda tangan/stempel yang diunggah (PNG/JPG).
                                </span>
                              </div>
                            )}
                          </div>
                          <p className="font-bold tracking-wide">{profile.fullName}</p>
                          <p>{profile.rank}</p>
                          <p className="font-mono text-[11px] tabular-nums">
                            NIP {profile.nip.replace(/^NIP\.?\s*/i, '')}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 text-[11px] text-slate-500">
                      <span>
                        {profile.updatedAt
                          ? `Terakhir diperbarui: ${formatTanggalIndonesia(profile.updatedAt)}`
                          : 'Profil bawaan sistem'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSignerProfile(authType, {
                            fullName: profile.fullName,
                            nip: profile.nip,
                            rank: profile.rank,
                            positionLines: profile.positionLines
                              .map((l) => l.trim())
                              .filter(Boolean),
                            signatureImageScale: profile.signatureImageScale,
                          });
                          setSpecimenFeedback((prev) => ({
                            ...prev,
                            [authType]: `Data profil ${profile.fullName} berhasil disimpan.`,
                          }));
                          setTimeout(
                            () => setSpecimenFeedback((prev) => ({ ...prev, [authType]: '' })),
                            2500
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-100"
                      >
                        <Save className="h-3.5 w-3.5 text-[#1E6091]" aria-hidden="true" />
                        <span>Simpan Perubahan Profil</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Kontrol Filter Periode & Ekspor Laporan Bulanan */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-end lg:gap-4">
            <div>
              <label
                htmlFor="recap-month-select"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <Calendar className="h-3.5 w-3.5 text-[#1E6091]" aria-hidden="true" />
                <span>Bulan Periode</span>
              </label>
              <select
                id="recap-month-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#0F2942] focus:border-[#1E6091] focus:outline-none sm:w-52"
              >
                {MONTH_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="recap-year-select"
                className="block text-xs font-semibold text-slate-700"
              >
                Tahun
              </label>
              <select
                id="recap-year-select"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-medium text-[#0F2942] focus:border-[#1E6091] focus:outline-none sm:w-28"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="recap-service-select"
                className="block text-xs font-semibold text-slate-700"
              >
                Jenis Layanan
              </label>
              <select
                id="recap-service-select"
                value={selectedServiceFilter}
                onChange={(e) =>
                  setSelectedServiceFilter(e.target.value as 'SEMUA' | ServiceCode)
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#0F2942] focus:border-[#1E6091] focus:outline-none sm:w-64"
              >
                <option value="SEMUA">Semua Layanan</option>
                <option value="PP">Pengesahan Peraturan Perusahaan (PP)</option>
                <option value="PKB">Pendaftaran PKB</option>
                <option value="PKWT">Pencatatan PKWT</option>
                <option value="LKS">LKS Bipartit &amp; SP/SB</option>
                <option value="MEDIASI">Mediasi HI</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="#pratinjau-laporan"
              className="text-xs font-semibold text-[#1E6091] underline-offset-2 hover:underline whitespace-nowrap"
            >
              Pratinjau Tabel ({recapReport.totalCount} berkas)
            </a>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Unduh Laporan Rekapitulasi (.CSV / Excel)</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>{exportNotice}</span>
          </div>
        )}
      </section>

      {/* 1. Indikator Angka Utama (4 Status + 3 Kinerja) */}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Total Permohonan Masuk</span>
              <BarChart3 className="h-4 w-4 text-[#1E6091]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-3xl font-bold text-[#0F2942] tabular-nums">
              {totalApplications}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">Seluruh pengajuan layanan HI</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Selesai / Terbit</span>
              <FileCheck2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-3xl font-bold text-emerald-800 tabular-nums">
              {completedApps.length}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">Tanda bukti elektronik terbit</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Dalam Proses</span>
              <Clock className="h-4 w-4 text-[#1E6091]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-3xl font-bold text-[#1E6091] tabular-nums">
              {inProgressAppsCount}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">Verifikasi &amp; mediasi substansi</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Perbaikan Berkas</span>
              <AlertTriangle className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-3xl font-bold text-[#B45309] tabular-nums">
              {revisionAppsCount}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">Menunggu revisi pemohon</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Penyelesaian Tepat Waktu (SLA)</span>
              <Clock className="h-4 w-4 text-[#1E6091]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#0F2942] tabular-nums">
              {onTimePercent}%
            </p>
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              {onTimeCount} dari {totalApplications} berkas memenuhi standar SLA
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Perusahaan Terdaftar PP/PKB</span>
              <Building2 className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#0F2942] tabular-nums">
              {mandatoryReportCompanies}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Tersebar di 7 kecamatan Kab. Mesuji
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Kasus Perselisihan Selesai</span>
              <Scale className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#0F2942] tabular-nums">
              {resolvedDisputes}{' '}
              <span className="text-base font-normal text-slate-400">/ {totalDisputes}</span>
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Penyelesaian mediasi hubungan industrial
            </p>
          </div>
        </div>
      </div>

      {/* 2. Bar Chart & Kecamatan Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Bar Chart: Jumlah Layanan per Kategori */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="font-display text-lg font-bold text-[#0F2942]">
              Volume Permohonan per Kategori Layanan
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Distribusi real-time berkas masuk dan selesai pada 5 modul layanan Bidang HI.
            </p>
          </div>

          <div className="mt-6 space-y-5">
            {categoryStats.map((cat) => {
              const totalWidth = Math.max(6, Math.round((cat.total / maxCategoryCount) * 100));
              const doneRatio = cat.total > 0 ? Math.round((cat.done / cat.total) * 100) : 0;

              return (
                <div key={cat.code} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0F2942]">
                      {cat.label} ({cat.code})
                    </span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {cat.total} berkas ({cat.done} terbit)
                    </span>
                  </div>
                  <div className="h-6 w-full overflow-hidden rounded-md bg-slate-100">
                    <div
                      className="flex h-full items-center bg-[#1E6091] transition-all"
                      style={{ width: `${cat.total === 0 ? 0 : totalWidth}%` }}
                    >
                      <div
                        className="h-full bg-[#0F2942]"
                        style={{ width: `${doneRatio}%` }}
                        title={`${cat.done} Selesai / Terbit`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex items-center gap-5 border-t border-slate-100 pt-4 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-xs bg-[#0F2942]" aria-hidden="true" />
              <span>Selesai / Terbit</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-xs bg-[#1E6091]" aria-hidden="true" />
              <span>Sedang Diproses</span>
            </div>
          </div>
        </section>

        {/* Kecamatan Mesuji Breakdown */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F2942]">
                Sebaran Perusahaan &amp; Pencatatan PKWT per Kecamatan
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Rekapitulasi 7 wilayah kecamatan di Kabupaten Mesuji.
              </p>
            </div>
            <MapPin className="h-5 w-5 text-[#1E6091] shrink-0" aria-hidden="true" />
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 pr-3 font-semibold">Kecamatan</th>
                  <th className="py-2.5 px-2 text-right font-semibold">Perusahaan</th>
                  <th className="py-2.5 px-2 text-right font-semibold">Berkas HI</th>
                  <th className="py-2.5 px-2 text-right font-semibold">PKWT</th>
                  <th className="py-2.5 pl-3 font-semibold w-28">Sebaran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {kecamatanStats.map((row) => {
                  const barPct = Math.round((row.perusahaanTerdata / maxKecCompany) * 100);
                  return (
                    <tr key={row.kecamatan} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-semibold text-[#0F2942]">
                        {row.kecamatan}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-slate-700 tabular-nums">
                        {row.perusahaanTerdata}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono font-semibold text-[#1E6091] tabular-nums">
                        {row.berkasMasuk}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-slate-700 tabular-nums">
                        {row.pekerjaPkwt} org
                      </td>
                      <td className="py-2.5 pl-3">
                        <div className="h-2.5 w-full overflow-hidden rounded bg-slate-100">
                          <div
                            className="h-full rounded bg-[#D97706]"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* 3. Simulasi Survei Indeks Kepuasan Masyarakat (IKM) */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Score & Unsur Breakdown */}
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1E6091]">
                  <Award className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                  <span>Pemantauan Mutu Pelayanan Publik (PermenPAN-RB No. 14/2017)</span>
                </div>
                <h2 className="mt-1 font-display text-xl font-bold text-[#0F2942]">
                  Indeks Kepuasan Masyarakat (IKM) Real-Time
                </h2>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-right">
                <p className="text-[11px] font-medium text-emerald-800">
                  Skor IKM ({ikmSummary.count} Responden)
                </p>
                <p className="font-mono text-2xl font-extrabold text-emerald-900 tabular-nums">
                  {ikmSummary.score.toFixed(2)}{' '}
                  <span className="text-sm font-bold">
                    · Mutu {ikmSummary.grade} ({ikmSummary.label})
                  </span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: 'Prosedur Layanan', value: avgElement('prosedur') },
                { label: 'Kecepatan Waktu', value: avgElement('kecepatan') },
                { label: 'Kompetensi Petugas', value: avgElement('kompetensi') },
                { label: 'Sistem SIMPATI-HI', value: avgElement('saranaDigital') },
              ].map((el) => (
                <div key={el.label} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-600">{el.label}</p>
                  <p className="mt-1 font-mono text-xl font-bold text-[#0F2942] tabular-nums">
                    {el.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
              <CheckCircle2
                className={`h-4 w-4 shrink-0 ${
                  ikmSurveys.length === 0
                    ? 'text-slate-400'
                    : ikmSummary.score >= 88.31
                      ? 'text-emerald-700'
                      : 'text-[#D97706]'
                }`}
                aria-hidden="true"
              />
              {ikmSurveys.length === 0 ? (
                <span>
                  Belum ada data survei IKM masuk. Target kinerja daerah:{' '}
                  <strong>&gt; 88,31 (Kategori Sangat Baik)</strong>.
                </span>
              ) : (
                <span>
                  Target kinerja daerah: <strong>&gt; 88,31 (Kategori Sangat Baik)</strong>. Status capaian saat ini:{' '}
                  <strong>
                    {ikmSummary.score >= 88.31
                      ? 'Melampaui Target Sangat Baik'
                      : 'Di Bawah Target 88,31 — Perlu Evaluasi'}
                  </strong>
                  .
                </span>
              )}
            </div>

            {/* Latest Survey Comments */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-[#0F2942]">
                Umpan Balik Responden Terbaru
              </h3>
              {ikmSurveys.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-500">
                  Belum ada umpan balik responden yang masuk.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {ikmSurveys.slice(0, 3).map((item) => (
                    <div key={item.id} className="p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#0F2942]">{item.respondentName}</span>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {getServiceInfo(item.serviceCode).code} ·{' '}
                          {formatTanggalIndonesia(item.submittedAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">"{item.comment}"</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Interactive IKM Simulation Input */}
          <form
            onSubmit={handleSimulateSurvey}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5 lg:col-span-5"
          >
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F2942]">
                  Simulasi Input Survei IKM
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Uji perubahan skor IKM real-time dengan menambahkan respons penilaian baru (skala 1–4).
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Responden / Perusahaan
                </label>
                <input
                  type="text"
                  value={simName}
                  onChange={(e) => setSimName(e.target.value)}
                  placeholder="Contoh: HRD PT Mesuji Perkasa"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Layanan yang Dinilai
                </label>
                <select
                  value={simService}
                  onChange={(e) => setSimService(e.target.value as ServiceCode)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                >
                  {SERVICE_CATALOG.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.shortTitle}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2.5 pt-1">
                {(
                  [
                    ['Prosedur', simProsedur, setSimProsedur],
                    ['Kecepatan', simKecepatan, setSimKecepatan],
                    ['Kompetensi', simKompetensi, setSimKompetensi],
                    ['Sistem Digital', simSarana, setSimSarana],
                  ] as const
                ).map(([label, val, setter]) => (
                  <div key={label} className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-700">{label}</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((scoreVal) => (
                        <button
                          key={scoreVal}
                          type="button"
                          onClick={() => setter(scoreVal)}
                          className={`h-7 w-7 rounded border font-mono text-xs font-semibold transition-colors ${
                            val === scoreVal
                              ? 'border-[#0F2942] bg-[#0F2942] text-white'
                              : 'border-slate-300 bg-white text-slate-600 hover:border-[#1E6091]'
                          }`}
                        >
                          {scoreVal}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Catatan Responden
                </label>
                <textarea
                  rows={2}
                  value={simComment}
                  onChange={(e) => setSimComment(e.target.value)}
                  placeholder="Masukan atau catatan mutu layanan..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-4 w-full rounded-lg bg-[#1E6091] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0F2942]"
            >
              Tambahkan ke Skor IKM Real-Time
            </button>
          </form>
        </div>
      </section>

      {/* 4. Pratinjau Tabel Laporan Rekapitulasi Bulanan */}
      <section
        id="pratinjau-laporan"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-start gap-3">
            <FileSpreadsheet className="mt-0.5 h-5 w-5 text-emerald-700 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-bold text-[#0F2942]">
                Pratinjau Laporan Rekapitulasi Bulanan (SIMPATI-HI)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                LAPORAN REKAPITULASI PELAYANAN HUBUNGAN INDUSTRIAL (SIMPATI-HI) - DISNAKERTRANS KABUPATEN MESUJI · Periode{' '}
                <strong className="text-[#0F2942]">{recapReport.periodLabel}</strong> ·{' '}
                <span>{recapReport.serviceLabel}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E6091] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Unduh .CSV / Excel</span>
          </button>
        </div>

        {recapReport.rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <FolderOpen className="mb-3 h-10 w-10 text-slate-400" aria-hidden="true" />
            {applications.length === 0 ? (
              <p className="max-w-md text-sm font-medium text-slate-600">
                Belum ada data permohonan masuk. Silakan ajukan permohonan baru melalui menu Pengajuan Layanan.
              </p>
            ) : (
              <>
                <p className="text-sm font-semibold text-[#0F2942]">
                  Tidak ada permohonan pada periode {recapReport.periodLabel} ({recapReport.serviceLabel}).
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Pilih bulan lain atau tampilkan seluruh tahun untuk melihat rekapitulasi berkas pelayanan.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMonth(0);
                    setSelectedServiceFilter('SEMUA');
                  }}
                  className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-50"
                >
                  Tampilkan Semua Bulan Tahun {selectedYear}
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-white text-slate-600">
                  <tr>
                    <th className="px-3.5 py-3 font-semibold">No</th>
                    <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Nomor Registrasi</th>
                    <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Tanggal Pengajuan</th>
                    <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Tanggal Terbit</th>
                    <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Jenis Layanan</th>
                    <th className="px-3.5 py-3 font-semibold">Nama Perusahaan / Pemohon</th>
                    <th className="px-3.5 py-3 font-semibold">Kecamatan</th>
                    <th className="px-3.5 py-3 text-right font-semibold whitespace-nowrap">
                      Jumlah TK
                    </th>
                    <th className="px-3.5 py-3 font-semibold">Status Akhir</th>
                    <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                      Nomor Surat Pengesahan
                    </th>
                    <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                      Verifikator Administrasi
                    </th>
                    <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Mediator HI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {recapReport.rows.map((row) => {
                    const matchedApp = applications.find(
                      (a) => a.registrationNumber === row.registrationNumber
                    );
                    return (
                      <tr key={row.registrationNumber} className="hover:bg-slate-50/80">
                        <td className="px-3.5 py-3 font-mono text-slate-500 tabular-nums">
                          {row.no}
                        </td>
                        <td className="px-3.5 py-3 font-mono font-semibold text-[#1E6091] whitespace-nowrap">
                          {row.registrationNumber}
                        </td>
                        <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap tabular-nums">
                          {row.submittedDate}
                        </td>
                        <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap tabular-nums">
                          {row.issuedDate}
                        </td>
                        <td className="px-3.5 py-3 font-medium text-[#0F2942] whitespace-nowrap">
                          {row.serviceTitle}
                        </td>
                        <td className="px-3.5 py-3 text-[#0F2942] min-w-[220px]">
                          {row.companyOrApplicant}
                        </td>
                        <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap">
                          {row.kecamatan}
                        </td>
                        <td className="px-3.5 py-3 text-right font-mono text-[#0F2942] tabular-nums">
                          {row.workerCount}
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          {matchedApp ? (
                            <StatusBadge status={matchedApp.status} />
                          ) : (
                            <span>{row.status}</span>
                          )}
                        </td>
                        <td className="px-3.5 py-3 font-mono text-slate-700 whitespace-nowrap">
                          {row.certificateNumber}
                        </td>
                        <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap">
                          {row.verifierAdmin}
                        </td>
                        <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap">
                          {row.mediatorHi}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Baris Ringkasan Total Bawah Tabel */}
            <div className="grid grid-cols-1 gap-4 border-t border-slate-200 bg-slate-50 px-6 py-4 text-xs sm:grid-cols-3">
              <div>
                <span className="text-slate-500">Total Permohonan</span>
                <p className="mt-0.5 font-mono text-base font-bold text-[#0F2942] tabular-nums">
                  {recapReport.totalCount} Berkas
                </p>
              </div>
              <div>
                <span className="text-slate-500">Total Selesai / Terbit</span>
                <p className="mt-0.5 font-mono text-base font-bold text-emerald-700 tabular-nums">
                  {recapReport.completedCount} Surat Terbit
                </p>
              </div>
              <div>
                <span className="text-slate-500">Rata-rata Waktu Penyelesaian</span>
                <p className="mt-0.5 font-mono text-base font-bold text-[#1E6091] tabular-nums">
                  {recapReport.averageDaysLabel}
                </p>
              </div>
            </div>
          </>
        )}
      </section>
        </>
      )}

      {/* Panel Pengaturan Sistem: Manajemen Data Sistem (Khusus Pimpinan / Admin) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[#0F2942]">
              <Database className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-[#0F2942] sm:text-base">
                Manajemen Data Sistem
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Kelola penyimpanan data transaksi pada browser lokal. Data referensi layanan, kecamatan, petugas verifikator, dan spesimen pejabat tetap tersimpan aman.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kosongkan Semua Data Transaksi (Reset ke Nol)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onLoadDemoData();
                setSystemDataNotice(
                  'Data contoh simulasi (8 permohonan layanan & 4 survei IKM) berhasil dimuat untuk keperluan demonstrasi.'
                );
                setTimeout(() => setSystemDataNotice(''), 4000);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2942] transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#1E6091]" aria-hidden="true" />
              <span>Muat Ulang Data Contoh (Mode Demo)</span>
            </button>
          </div>
        </div>

        {systemDataNotice && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>{systemDataNotice}</span>
          </div>
        )}
      </section>

      {/* Dialog Konfirmasi Kosongkan Data Transaksi */}
      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-clear-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="confirm-clear-title"
                    className="font-display text-base font-bold text-[#0F2942]"
                  >
                    Konfirmasi Reset Data Transaksi
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Apakah Anda yakin ingin menghapus seluruh data permohonan dari penyimpanan lokal? Tindakan ini tidak dapat dibatalkan.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                aria-label="Tutup konfirmasi"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0F2942]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllTransactions();
                  setConfirmClearOpen(false);
                  setSystemDataNotice(
                    'Seluruh data transaksi permohonan dan survei IKM telah dihapus. Aplikasi kini dalam kondisi bersih (nol data).'
                  );
                  setTimeout(() => setSystemDataNotice(''), 4000);
                }}
                className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
              >
                Ya, Hapus Semua Data Transaksi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
