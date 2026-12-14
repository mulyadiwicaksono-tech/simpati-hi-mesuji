import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Edit3,
  FileSignature,
  Printer,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  PkwtAgreementDetails,
  ServiceApplication,
  SignerAuthorityType,
  SignerSpecimenProfile,
} from '../types/simpati';
import { formatTanggalIndonesia } from '../utils/formatters';
import { readSignatureImageFile } from '../utils/imageUpload';

interface PkwtAgreementModalProps {
  application: ServiceApplication | null;
  signerProfiles?: Record<SignerAuthorityType, SignerSpecimenProfile>;
  onUpdatePkwtAgreement?: (appId: string, details: PkwtAgreementDetails) => void;
  onOpenValidation?: (registrationNumber: string, token: string) => void;
  onClose: () => void;
}

export function PkwtAgreementModal({
  application,
  signerProfiles,
  onUpdatePkwtAgreement,
  onOpenValidation,
  onClose,
}: PkwtAgreementModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Editable PKWT party & agreement fields
  const [agreementLocation, setAgreementLocation] = useState('');
  const [agreementDate, setAgreementDate] = useState('');
  const [jobPosition, setJobPosition] = useState('');
  const [contractDurationLabel, setContractDurationLabel] = useState('');
  const [employerSignerName, setEmployerSignerName] = useState('');
  const [employerSignerRole, setEmployerSignerRole] = useState('');
  const [employerSignatureDataUrl, setEmployerSignatureDataUrl] = useState<string | undefined>(
    undefined
  );
  const [workerSignerName, setWorkerSignerName] = useState('');
  const [workerSignatureDataUrl, setWorkerSignatureDataUrl] = useState<string | undefined>(
    undefined
  );

  useEffect(() => {
    if (!application) return;
    const pkwt = application.pkwtAgreement;
    const fallbackDate = (application.submittedAt || new Date().toISOString()).slice(0, 10);

    setAgreementLocation(
      pkwt?.agreementLocation || `${application.kecamatan}, Kabupaten Mesuji`
    );
    setAgreementDate(pkwt?.agreementDate || fallbackDate);
    setJobPosition(pkwt?.jobPosition || 'Tenaga Operasional / Pelaksana');
    setContractDurationLabel(pkwt?.contractDurationLabel || '12 (Dua Belas) Bulan');
    setEmployerSignerName(pkwt?.employerSignerName || application.applicantName);
    setEmployerSignerRole(pkwt?.employerSignerRole || application.applicantRole || 'Pimpinan / HRD');
    setEmployerSignatureDataUrl(pkwt?.employerSignatureDataUrl);
    setWorkerSignerName(pkwt?.workerSignerName || 'Pekerja / Penerima Kerja');
    setWorkerSignatureDataUrl(pkwt?.workerSignatureDataUrl);
    setEditorOpen(false);
    setSavedNotice(false);
    setUploadError('');
  }, [application]);

  useEffect(() => {
    if (!application || application.status !== 'Selesai / Terbit') {
      setQrDataUrl('');
      return;
    }
    const token = `TTE-${application.registrationNumber.replace('REG-', '')}`;
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://simpati-hi.mesujikab.go.id';
    const validationUrl = `${origin}/validasi?reg=${encodeURIComponent(
      application.registrationNumber
    )}&token=${encodeURIComponent(token)}`;

    QRCode.toDataURL(validationUrl, {
      width: 160,
      margin: 1,
      color: {
        dark: '#0F2942',
        light: '#FFFFFF',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [application]);

  if (!application) return null;

  const isIssued = application.status === 'Selesai / Terbit';
  const verificationCode = `TTE-${application.registrationNumber.replace('REG-', '')}`;
  const certNumber = application.certificateNumber ?? '560/025/IV.09/MSJ/2026';
  const issuedDateFormatted = formatTanggalIndonesia(
    application.issuedAt ?? application.updatedAt
  );
  const formattedAgreementDate = formatTanggalIndonesia(agreementDate || application.submittedAt);

  // Official recorder block (Kabid HI default)
  const defaultKabidProfile = signerProfiles?.an_kepala_dinas;
  const recorderFullName =
    application.certificateSigner?.fullName ||
    defaultKabidProfile?.fullName ||
    'MULYADI, S.Kep';
  const rawRecorderNip =
    application.certificateSigner?.nip ||
    defaultKabidProfile?.nip ||
    '19820910 200501 1 007';
  const recorderNip = rawRecorderNip.replace(/^NIP\.?\s*/i, '').trim();

  const handleUploadPartySignature = async (
    party: 'employer' | 'worker',
    fileList: FileList | null
  ) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError('');
    try {
      const dataUrl = await readSignatureImageFile(fileList[0]);
      if (party === 'employer') {
        setEmployerSignatureDataUrl(dataUrl);
      } else {
        setWorkerSignatureDataUrl(dataUrl);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal memuat gambar tanda tangan.'
      );
    }
  };

  const handleSavePartyDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdatePkwtAgreement) {
      setEditorOpen(false);
      return;
    }
    onUpdatePkwtAgreement(application.id, {
      agreementLocation:
        agreementLocation.trim() || `${application.kecamatan}, Kabupaten Mesuji`,
      agreementDate: agreementDate || new Date().toISOString().slice(0, 10),
      employerSignerName: employerSignerName.trim() || application.applicantName,
      employerSignerRole:
        employerSignerRole.trim() || application.applicantRole || 'Pimpinan / HRD',
      employerSignatureDataUrl,
      workerSignerName: workerSignerName.trim() || 'Pekerja / Penerima Kerja',
      workerSignatureDataUrl,
      jobPosition: jobPosition.trim() || 'Tenaga Operasional / Pelaksana',
      contractDurationLabel: contractDurationLabel.trim() || '12 (Dua Belas) Bulan',
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
    setEditorOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pkwt-modal-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Modal Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5 print:hidden">
          <div className="flex items-center gap-2">
            <FileSignature className="h-5 w-5 text-[#1E6091]" aria-hidden="true" />
            <h2 id="pkwt-modal-title" className="font-display text-sm font-bold text-[#0F2942]">
              Pratinjau &amp; Cetak Perjanjian Kerja (PKWT)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onUpdatePkwtAgreement && (
              <button
                type="button"
                onClick={() => setEditorOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                <Edit3 className="h-3.5 w-3.5 text-[#1E6091]" aria-hidden="true" />
                <span>
                  {editorOpen ? 'Tutup Editor Para Pihak' : 'Edit / Unggah TTD Para Pihak'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F2942] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E6091] whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau perjanjian kerja PKWT"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200 hover:text-[#0F2942]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Editor for Employer & Worker Signatures */}
        {editorOpen && (
          <form
            onSubmit={handleSavePartyDetails}
            className="max-h-[45vh] overflow-y-auto border-b border-slate-200 bg-slate-50 px-5 py-4 print:hidden"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0F2942]">
                Kelengkapan Penanda Tangan &amp; Spesimen Tanda Tangan Para Pihak PKWT
              </p>
              <button
                type="submit"
                className="rounded-lg bg-[#1E6091] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2942]"
              >
                Simpan ke Naskah PKWT
              </button>
            </div>

            {uploadError && (
              <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                {uploadError}
              </p>
            )}

            <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700">
                  Tempat Penandatanganan
                </label>
                <input
                  type="text"
                  value={agreementLocation}
                  onChange={(e) => setAgreementLocation(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700">
                  Tanggal Perjanjian
                </label>
                <input
                  type="date"
                  value={agreementDate}
                  onChange={(e) => setAgreementDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700">
                  Jabatan Pekerjaan
                </label>
                <input
                  type="text"
                  value={jobPosition}
                  onChange={(e) => setJobPosition(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700">
                  Jangka Waktu PKWT
                </label>
                <input
                  type="text"
                  value={contractDurationLabel}
                  onChange={(e) => setContractDurationLabel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Employer Box */}
              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                <p className="text-xs font-bold text-[#0F2942]">
                  Pihak Pertama — Pemberi Kerja
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Nama Penanda Tangan
                    </label>
                    <input
                      type="text"
                      value={employerSignerName}
                      onChange={(e) => setEmployerSignerName(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Jabatan Pimpinan / HRD
                    </label>
                    <input
                      type="text"
                      value={employerSignerRole}
                      onChange={(e) => setEmployerSignerRole(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#1E6091]/35 bg-[#1E6091]/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#1E6091] hover:bg-[#1E6091]/10">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {employerSignatureDataUrl
                        ? 'Ganti TTD & Stempel Perusahaan'
                        : 'Unggah TTD & Stempel (PNG/JPG)'}
                    </span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg"
                      className="sr-only"
                      onChange={(e) => handleUploadPartySignature('employer', e.target.files)}
                    />
                  </label>
                  {employerSignatureDataUrl && (
                    <button
                      type="button"
                      onClick={() => setEmployerSignatureDataUrl(undefined)}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Worker Box */}
              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                <p className="text-xs font-bold text-[#0F2942]">
                  Pihak Kedua — Penerima Kerja (Pekerja)
                </p>
                <div className="mt-2.5">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Nama Lengkap Pekerja
                  </label>
                  <input
                    type="text"
                    value={workerSignerName}
                    onChange={(e) => setWorkerSignerName(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#1E6091]/35 bg-[#1E6091]/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#1E6091] hover:bg-[#1E6091]/10">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {workerSignatureDataUrl
                        ? 'Ganti TTD Pekerja'
                        : 'Unggah TTD Pekerja (PNG/JPG)'}
                    </span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg"
                      className="sr-only"
                      onChange={(e) => handleUploadPartySignature('worker', e.target.files)}
                    />
                  </label>
                  {workerSignatureDataUrl && (
                    <button
                      type="button"
                      onClick={() => setWorkerSignatureDataUrl(undefined)}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </form>
        )}

        {savedNotice && (
          <div className="flex items-center gap-2 border-b border-emerald-200 bg-emerald-50 px-5 py-2 text-xs font-medium text-emerald-900 print:hidden">
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>Data penanda tangan para pihak berhasil disimpan pada dokumen PKWT.</span>
          </div>
        )}

        {/* Printable PKWT Employment Agreement Document */}
        <div className="overflow-y-auto bg-slate-100/70 p-4 sm:p-8">
          <div
            id="printable-pkwt"
            className="mx-auto max-w-[780px] rounded-lg border border-slate-300 bg-white p-7 text-[#0F2942] shadow-xs sm:p-11"
          >
            {/* Document Header */}
            <div className="border-b-2 border-[#0F2942] pb-4 text-center">
              <h3 className="font-display text-base font-extrabold tracking-wide text-[#0F2942] uppercase">
                PERJANJIAN KERJA WAKTU TERTENTU (PKWT)
              </h3>
              <p className="mt-1 font-mono text-xs font-semibold text-slate-700">
                Nomor Registrasi Pencatatan SIMPATI-HI: {application.registrationNumber}
              </p>
            </div>

            {/* Intro & Parties */}
            <div className="mt-5 space-y-3.5 text-xs leading-relaxed text-slate-800 sm:text-[13px]">
              <p>
                Pada hari ini, tanggal <strong>{formattedAgreementDate}</strong>, bertempat di{' '}
                <strong>{agreementLocation}</strong>, kami yang bertanda tangan di bawah ini telah
                sepakat untuk mengikatkan diri dalam Perjanjian Kerja Waktu Tertentu (PKWT) sesuai
                ketentuan Undang-Undang Nomor 27 Tahun 2026 tentang Perlindungan Tenaga Kerja dan
                Peraturan Pemerintah Nomor 35 Tahun 2021:
              </p>

              <div className="rounded-md border border-slate-200 bg-slate-50/60 p-3.5 space-y-2">
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-12">
                  <span className="font-bold text-[#0F2942] sm:col-span-3">1. PIHAK PERTAMA</span>
                  <div className="sm:col-span-9">
                    <p>
                      <strong>{employerSignerName}</strong>, selaku{' '}
                      <strong>{employerSignerRole}</strong>, bertindak untuk dan atas nama{' '}
                      <strong>{application.companyOrOrgName}</strong>, berkedudukan di{' '}
                      {application.address} (selanjutnya disebut sebagai{' '}
                      <strong>PEMBERI KERJA</strong>).
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-1 border-t border-slate-200 pt-2 sm:grid-cols-12">
                  <span className="font-bold text-[#0F2942] sm:col-span-3">2. PIHAK KEDUA</span>
                  <div className="sm:col-span-9">
                    <p>
                      <strong>{workerSignerName}</strong>, dalam hubungan kerja ini bertindak
                      untuk dan atas nama diri sendiri sebagai tenaga kerja pada jabatan{' '}
                      <strong>{jobPosition}</strong> (selanjutnya disebut sebagai{' '}
                      <strong>PENERIMA KERJA</strong>).
                    </p>
                  </div>
                </div>
              </div>

              {/* Concise Legal & Employment Clauses */}
              <div className="space-y-2 pt-1">
                <p>
                  <strong>Pasal 1 (Ruang Lingkup &amp; Jangka Waktu):</strong> Pihak Pertama
                  mempekerjakan Pihak Kedua pada sektor {application.sector} dengan jabatan{' '}
                  <strong>{jobPosition}</strong> untuk jangka waktu{' '}
                  <strong>{contractDurationLabel}</strong> (bagian dari pengajuan pencatatan{' '}
                  {application.workerCount} orang pekerja di Wilayah Kecamatan{' '}
                  {application.kecamatan}, Kabupaten Mesuji).
                </p>
                <p>
                  <strong>Pasal 2 (Hak Normatif, K3 &amp; Perlindungan Tenaga Kerja):</strong> Pihak
                  Pertama wajib memenuhi hak normatif upah layak, waktu kerja dan istirahat sesuai
                  ketentuan peraturan perundang-undangan, kepesertaan program jaminan sosial
                  ketenagakerjaan dan kesehatan, keselamatan kerja (K3), serta pemberian uang
                  kompensasi pada saat berakhirnya jangka waktu PKWT sesuai PP Nomor 35 Tahun 2021
                  dan UU Nomor 27 Tahun 2026.
                </p>
                <p>
                  <strong>Pasal 3 (Penutup):</strong> Perjanjian Kerja ini dibuat rangkap yang
                  cukup, memiliki kekuatan hukum yang sama, dan dicatatkan pada Dinas Tenaga Kerja
                  dan Transmigrasi Kabupaten Mesuji melalui sistem SIMPATI-HI.
                </p>
              </div>
            </div>

            {/* Closing Location & Date Line above the 2-Column Signature Grid */}
            <div className="mt-8 break-inside-avoid">
              <div className="mb-6 flex justify-center sm:justify-end">
                <table className="text-xs text-[#0F2942] sm:text-[13px]">
                  <tbody>
                    <tr>
                      <td className="pr-2">Dibuat dan ditandatangani di</td>
                      <td className="px-1.5">:</td>
                      <td className="font-semibold">{agreementLocation}</td>
                    </tr>
                    <tr>
                      <td className="pr-2 pt-0.5">Pada tanggal</td>
                      <td className="px-1.5 pt-0.5">:</td>
                      <td className="pt-0.5 font-semibold">{formattedAgreementDate}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 2 Parallel Borderless Signature Columns (50% Left & 50% Right) */}
              <div className="grid grid-cols-2 gap-6 sm:gap-10">
                {/* Left Column — PIHAK PERTAMA (PEMBERI KERJA) */}
                <div className="flex flex-col justify-between text-center text-xs text-[#0F2942] sm:text-[13px]">
                  <div>
                    <p className="font-bold tracking-wide">PIHAK PERTAMA,</p>
                    <p className="font-bold tracking-wide">PEMBERI KERJA</p>
                    <p className="mt-1 text-[11px] leading-snug text-slate-700 sm:text-xs">
                      {employerSignerRole} — {application.companyOrOrgName}
                    </p>
                  </div>

                  {/* Signature & Company Stamp Space (~3-4 lines) */}
                  <div className="my-3 flex min-h-[92px] items-center justify-center px-2 py-1">
                    {employerSignatureDataUrl ? (
                      <img
                        src={employerSignatureDataUrl}
                        alt={`Tanda Tangan ${employerSignerName}`}
                        style={{ mixBlendMode: 'multiply' }}
                        className="max-h-[84px] w-auto max-w-full object-contain"
                      />
                    ) : (
                      <div className="h-[72px] w-full" aria-hidden="true" />
                    )}
                  </div>

                  <p className="font-bold text-[#0F2942] underline underline-offset-4">
                    {employerSignerName}
                  </p>
                </div>

                {/* Right Column — PIHAK KEDUA (PENERIMA KERJA / PEKERJA) */}
                <div className="flex flex-col justify-between text-center text-xs text-[#0F2942] sm:text-[13px]">
                  <div>
                    <p className="font-bold tracking-wide">PIHAK KEDUA,</p>
                    <p className="font-bold tracking-wide">PENERIMA KERJA</p>
                    <p className="mt-1 text-[11px] leading-snug text-slate-700 sm:text-xs">
                      {jobPosition}
                    </p>
                  </div>

                  {/* Signature Space with Dashed Meterai Box on Left + Worker Signature */}
                  <div className="my-3 flex min-h-[92px] items-center justify-center gap-3 px-2 py-1">
                    <div className="flex h-12 w-20 shrink-0 items-center justify-center border border-dashed border-slate-400 px-1 text-center text-[9.5px] leading-tight font-medium text-slate-500">
                      Meterai
                      <br />
                      Rp10.000
                    </div>
                    {workerSignatureDataUrl ? (
                      <img
                        src={workerSignatureDataUrl}
                        alt={`Tanda Tangan ${workerSignerName}`}
                        style={{ mixBlendMode: 'multiply' }}
                        className="max-h-[84px] w-auto max-w-[160px] object-contain"
                      />
                    ) : (
                      <div className="h-[72px] w-24" aria-hidden="true" />
                    )}
                  </div>

                  <p className="font-bold text-[#0F2942] underline underline-offset-4">
                    {workerSignerName}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom-Center "Mengetahui / Dicatat Oleh" Block (Only when Status === 'Selesai / Terbit') */}
            {isIssued && (
              <div className="mt-10 break-inside-avoid border-t border-slate-200 pt-6 text-center text-xs text-[#0F2942] sm:text-[13px]">
                <p className="font-semibold">
                  Telah dicatatkan pada Dinas Tenaga Kerja dan Transmigrasi Kabupaten Mesuji
                </p>
                <p className="mt-0.5 font-mono text-[11px] font-semibold text-slate-700">
                  Nomor: {certNumber} | Tanggal: {issuedDateFormatted}
                </p>
                <p className="mt-3 font-bold tracking-wide">
                  KEPALA BIDANG HUBUNGAN INDUSTRIAL,
                </p>

                <div className="my-3 flex flex-col items-center justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenValidation?.(application.registrationNumber, verificationCode)
                    }
                    title="Klik QR Code untuk simulasi pemindaian validasi"
                    className="cursor-pointer rounded border border-slate-200 bg-white p-1.5 transition-all hover:border-[#1E6091] hover:ring-2 hover:ring-[#1E6091]/20 print:border-slate-200 print:ring-0"
                  >
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt={`QR Validasi Pencatatan PKWT ${application.registrationNumber}`}
                        className="h-20 w-20"
                      />
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center bg-slate-100 text-[10px] text-slate-500">
                        QR TTE
                      </div>
                    )}
                  </button>
                  {onOpenValidation && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenValidation(application.registrationNumber, verificationCode)
                      }
                      className="mt-1 text-[10px] font-medium text-[#1E6091] underline underline-offset-2 hover:text-[#0F2942] print:hidden"
                    >
                      Klik QR Code untuk simulasi pemindaian validasi
                    </button>
                  )}
                </div>

                <p className="font-bold text-[#0F2942] tracking-wide">{recorderFullName}</p>
                <p className="mt-0.5 font-mono text-xs text-slate-800 tabular-nums">
                  NIP. {recorderNip}
                </p>
              </div>
            )}

            {/* Print Footnote */}
            <div className="mt-8 border-t border-slate-200 pt-3 text-[8.5pt] text-slate-500">
              Dokumen naskah Perjanjian Kerja Waktu Tertentu (PKWT) melalui sistem SIMPATI-HI Dinas Tenaga Kerja dan Transmigrasi Kabupaten Mesuji.
              {!isIssued && ' (Status saat ini: Dalam proses verifikasi — belum diterbitkan nomor pencatatan resmi).'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
