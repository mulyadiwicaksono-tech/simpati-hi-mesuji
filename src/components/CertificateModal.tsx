import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Download, Edit3, Printer, ShieldCheck, X } from 'lucide-react';
import { DEFAULT_CERTIFICATE_SIGNER } from '../hooks/useSimpatiStore';
import {
  CertificateSigner,
  ServiceApplication,
  SignatureMethod,
  SignerAuthorityType,
  SignerSpecimenProfile,
} from '../types/simpati';
import { formatTanggalIndonesia, getServiceInfo } from '../utils/formatters';
import { SignatureSettingsControl } from './SignatureSettingsControl';

interface CertificateModalProps {
  application: ServiceApplication | null;
  signerProfiles?: Record<SignerAuthorityType, SignerSpecimenProfile>;
  onUpdateSigner?: (appId: string, signer: CertificateSigner) => void;
  onOpenValidation?: (registrationNumber: string, token: string) => void;
  onClose: () => void;
}

function formatPositionLine(line: string, isLastLine: boolean): string {
  const trimmed = line.trim();
  const hasAnPrefix = /^a\.n\.\s+/i.test(trimmed);
  let formatted = hasAnPrefix
    ? `a.n. ${trimmed.replace(/^a\.n\.\s+/i, '').toUpperCase()}`
    : trimmed.toUpperCase();

  if (isLastLine && !formatted.endsWith(',')) {
    formatted = `${formatted},`;
  }
  return formatted;
}

function formatCleanNip(rawNip: string): string {
  const cleaned = rawNip.replace(/^NIP\.?\s*/i, '').trim();
  return cleaned ? `NIP ${cleaned}` : '';
}

export function CertificateModal({
  application,
  signerProfiles,
  onUpdateSigner,
  onOpenValidation,
  onClose,
}: CertificateModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);

  const [authorityType, setAuthorityType] = useState<SignerAuthorityType>(
    DEFAULT_CERTIFICATE_SIGNER.authorityType
  );
  const [positionText, setPositionText] = useState(
    DEFAULT_CERTIFICATE_SIGNER.positionLines.join('\n')
  );
  const [fullName, setFullName] = useState(DEFAULT_CERTIFICATE_SIGNER.fullName);
  const [rank, setRank] = useState(DEFAULT_CERTIFICATE_SIGNER.rank);
  const [nip, setNip] = useState(DEFAULT_CERTIFICATE_SIGNER.nip);
  const [signatureMethod, setSignatureMethod] = useState<SignatureMethod>('qr_only');
  const [signatureImageDataUrl, setSignatureImageDataUrl] = useState<string | undefined>(undefined);
  const [signatureImageScale, setSignatureImageScale] = useState<number>(100);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!application) return;
    const auth: SignerAuthorityType =
      application.certificateSigner?.authorityType ?? DEFAULT_CERTIFICATE_SIGNER.authorityType;
    const profile = signerProfiles?.[auth];
    const activeSigner = application.certificateSigner;

    setAuthorityType(auth);
    setPositionText(
      (activeSigner?.positionLines ?? profile?.positionLines ?? DEFAULT_CERTIFICATE_SIGNER.positionLines).join(
        '\n'
      )
    );
    setFullName(activeSigner?.fullName ?? profile?.fullName ?? DEFAULT_CERTIFICATE_SIGNER.fullName);
    setRank(activeSigner?.rank ?? profile?.rank ?? DEFAULT_CERTIFICATE_SIGNER.rank);
    setNip(
      (activeSigner?.nip ?? profile?.nip ?? DEFAULT_CERTIFICATE_SIGNER.nip).replace(/^NIP\.?\s*/i, '')
    );
    setSignatureMethod(activeSigner?.signatureMethod ?? 'qr_only');
    setSignatureImageDataUrl(activeSigner?.signatureImageDataUrl ?? profile?.signatureImageDataUrl);
    setSignatureImageScale(
      activeSigner?.signatureImageScale ?? profile?.signatureImageScale ?? 100
    );
    setEditorOpen(false);
    setSavedNotice(false);
  }, [application]);

  const currentSignerLines = positionText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const effectiveLines =
    currentSignerLines.length > 0
      ? currentSignerLines
      : DEFAULT_CERTIFICATE_SIGNER.positionLines;

  useEffect(() => {
    if (!application) return;
    const token = `TTE-${application.registrationNumber.replace('REG-', '')}`;
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://simpati-hi.mesujikab.go.id';
    const validationUrl = `${origin}/validasi?reg=${encodeURIComponent(
      application.registrationNumber
    )}&token=${encodeURIComponent(token)}`;

    QRCode.toDataURL(validationUrl, {
      width: 180,
      margin: 1,
      color: {
        dark: '#0F2942',
        light: '#FFFFFF',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [application, fullName, nip]);

  if (!application) return null;

  const serviceInfo = getServiceInfo(application.serviceCode);
  const certNumber = application.certificateNumber ?? '560/025/IV.09/MSJ/2026';
  const issuedDate = formatTanggalIndonesia(application.issuedAt ?? application.updatedAt);
  const verificationCode = `TTE-${application.registrationNumber.replace('REG-', '')}`;

  const handleAuthoritySwitch = (type: SignerAuthorityType) => {
    setAuthorityType(type);
    const profile = signerProfiles?.[type];
    if (profile) {
      setPositionText(profile.positionLines.join('\n'));
      setFullName(profile.fullName);
      setRank(profile.rank);
      setNip(profile.nip.replace(/^NIP\.?\s*/i, ''));
      setSignatureImageDataUrl(profile.signatureImageDataUrl);
      setSignatureImageScale(profile.signatureImageScale ?? 100);
    } else if (type === 'an_kepala_dinas') {
      setPositionText(
        [
          'a.n. KEPALA DINAS TENAGA KERJA DAN TRANSMIGRASI',
          'KABUPATEN MESUJI',
          'KEPALA BIDANG HUBUNGAN INDUSTRIAL,',
        ].join('\n')
      );
    } else {
      setPositionText(
        [
          'KEPALA DINAS TENAGA KERJA DAN TRANSMIGRASI',
          'KABUPATEN MESUJI,',
        ].join('\n')
      );
    }
  };

  const handleApplySigner = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateSigner) {
      onUpdateSigner(application.id, {
        authorityType,
        positionLines: effectiveLines,
        fullName: fullName.trim() || DEFAULT_CERTIFICATE_SIGNER.fullName,
        rank: rank.trim(),
        nip: nip.trim().replace(/^NIP\.?\s*/i, ''),
        signatureMethod,
        signatureImageDataUrl,
        signatureImageScale,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    }
    setEditorOpen(false);
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `QR-TTE-${application.registrationNumber}.png`;
    link.click();
  };

  const handleCopyValidationCode = async () => {
    try {
      await navigator.clipboard.writeText(
        `${verificationCode} | ${application.registrationNumber} | ${certNumber}`
      );
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-modal-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Modal Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5 print:hidden">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#1E6091]" aria-hidden="true" />
            <h2 id="certificate-modal-title" className="font-display text-sm font-bold text-[#0F2942]">
              Pratinjau &amp; Cetak Surat Tanda Bukti Elektronik
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditorOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Edit3 className="h-3.5 w-3.5 text-[#1E6091]" aria-hidden="true" />
              <span>{editorOpen ? 'Tutup Editor Pejabat' : 'Atur Pejabat Penanda Tangan'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadQr}
              disabled={!qrDataUrl}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] transition-colors hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh QR</span>
            </button>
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
              aria-label="Tutup pratinjau tanda bukti"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200 hover:text-[#0F2942]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Signer Configuration Drawer (Hidden on Print) */}
        {editorOpen && (
          <form
            onSubmit={handleApplySigner}
            className="border-b border-slate-200 bg-slate-50 px-5 py-4 print:hidden"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0F2942]">
                Konfigurasi Pejabat Penanda Tangan (Permendagri Nomor 1 Tahun 2023)
              </p>
              <div className="flex rounded-md border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => handleAuthoritySwitch('an_kepala_dinas')}
                  className={`rounded px-2.5 py-1 transition-colors ${
                    authorityType === 'an_kepala_dinas'
                      ? 'bg-[#0F2942] text-white'
                      : 'text-slate-600 hover:text-[#0F2942]'
                  }`}
                >
                  Opsi 1: a.n. Kepala Dinas (Kabid HI)
                </button>
                <button
                  type="button"
                  onClick={() => handleAuthoritySwitch('kepala_dinas')}
                  className={`rounded px-2.5 py-1 transition-colors ${
                    authorityType === 'kepala_dinas'
                      ? 'bg-[#0F2942] text-white'
                      : 'text-slate-600 hover:text-[#0F2942]'
                  }`}
                >
                  Opsi 2: Langsung Kepala Dinas
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Susunan Baris Jabatan
                </label>
                <textarea
                  rows={3}
                  value={positionText}
                  onChange={(e) => setPositionText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                />
              </div>
              <div className="space-y-2.5 sm:col-span-7">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Nama Lengkap &amp; Gelar
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="MULYADI, S.Kep"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Pangkat / Golongan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={rank}
                      onChange={(e) => setRank(e.target.value)}
                      placeholder="Pembina (III/d)"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div className="flex-1 min-w-[180px]">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      NIP (ditampilkan tanpa titik setelah kata NIP)
                    </label>
                    <input
                      type="text"
                      value={nip}
                      onChange={(e) => setNip(e.target.value)}
                      placeholder="19820910 200501 1 007"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#1E6091] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2942] whitespace-nowrap shrink-0"
                  >
                    Terapkan ke Surat
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-3">
              <SignatureSettingsControl
                signatureMethod={signatureMethod}
                onChangeMethod={setSignatureMethod}
                imageDataUrl={signatureImageDataUrl}
                onChangeImage={setSignatureImageDataUrl}
                imageScale={signatureImageScale}
                onChangeScale={setSignatureImageScale}
                hasSavedProfileSpecimen={Boolean(
                  signerProfiles?.[authorityType]?.signatureImageDataUrl
                )}
                onRestoreProfileSpecimen={() => {
                  const profile = signerProfiles?.[authorityType];
                  setSignatureImageDataUrl(profile?.signatureImageDataUrl);
                  setSignatureImageScale(profile?.signatureImageScale ?? 100);
                }}
                signerFullName={fullName || DEFAULT_CERTIFICATE_SIGNER.fullName}
              />
            </div>
          </form>
        )}

        {savedNotice && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-5 py-2 text-xs font-medium text-emerald-900 print:hidden">
            Data pejabat penanda tangan berhasil diperbarui pada surat.
          </div>
        )}

        {/* Printable Official Document */}
        <div className="overflow-y-auto bg-slate-100/70 p-4 sm:p-8">
          <div
            id="printable-certificate"
            className="mx-auto flex min-h-[840px] max-w-[780px] flex-col justify-between rounded-lg border border-slate-300 bg-white p-7 text-[#0F2942] shadow-xs sm:p-11"
          >
            <div>
              {/* Official Kop Surat */}
              <div className="flex items-center gap-4 border-b-[3px] border-double border-[#0F2942] pb-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-[#0F2942]/20 bg-slate-50">
                  <svg
                    viewBox="0 0 64 64"
                    className="h-12 w-12 text-[#0F2942]"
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
                <div className="flex-1 text-center">
                  <p className="font-display text-xs font-bold tracking-wider text-slate-800 uppercase">
                    Pemerintah Kabupaten Mesuji
                  </p>
                  <p className="font-display text-base font-extrabold tracking-tight text-[#0F2942] sm:text-lg">
                    DINAS TENAGA KERJA DAN TRANSMIGRASI
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Komplek Perkantoran Pemerintah Daerah Kabupaten Mesuji, Desa Brabasan, Kec. Tanjung Raya
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Laman: simpati-hi.mesujikab.go.id · Pos-el: disnakertrans@mesujikab.go.id
                  </p>
                </div>
              </div>

              {/* Letter Title & Number */}
              <div className="mt-6 text-center">
                <h3 className="font-display text-sm font-bold tracking-wide underline underline-offset-4 sm:text-base">
                  SURAT TANDA BUKTI PENCATATAN / PENGESAHAN
                </h3>
                <p className="mt-1 font-mono text-xs font-semibold text-[#0F2942]">
                  Nomor: {certNumber}
                </p>
              </div>

              {(application.serviceCode === 'PP' ||
                application.serviceCode === 'PKB' ||
                application.serviceCode === 'PKWT') && (
                <div className="mt-5 flex gap-2.5 text-xs leading-relaxed text-slate-800 sm:text-[13px]">
                  <span className="w-20 shrink-0 font-bold text-[#0F2942]">Mengingat</span>
                  <span className="shrink-0 font-bold text-[#0F2942]">:</span>
                  <p className="flex-1 italic text-slate-800">
                    Memperhatikan ketentuan Undang-Undang Nomor 27 Tahun 2026 tentang Perlindungan Tenaga Kerja dan peraturan perundang-undangan di bidang ketenagakerjaan yang berlaku.
                  </p>
                </div>
              )}

              <p className="mt-4 text-xs leading-relaxed text-slate-800 sm:text-[13px]">
                Berdasarkan hasil verifikasi administrasi dan telaah substansi melalui Sistem Informasi dan Administrasi Pelayanan Hubungan Industrial (SIMPATI-HI), Dinas Tenaga Kerja dan Transmigrasi Kabupaten Mesuji menerangkan bahwa permohonan berikut telah memenuhi ketentuan peraturan perundang-undangan:
              </p>

              {/* Details Table */}
              <div className="mt-4 overflow-hidden rounded-md border border-slate-300">
                <table className="w-full text-left text-xs sm:text-[13px]">
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <th className="w-44 bg-slate-50 px-3.5 py-2 font-semibold text-slate-700">
                        Nomor Registrasi
                      </th>
                      <td className="px-3.5 py-2 font-mono font-semibold text-[#0F2942]">
                        {application.registrationNumber}
                      </td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-3.5 py-2 font-semibold text-slate-700">
                        Jenis Layanan
                      </th>
                      <td className="px-3.5 py-2 font-semibold text-[#0F2942]">
                        {serviceInfo.title}
                      </td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-3.5 py-2 font-semibold text-slate-700">
                        Perusahaan / Lembaga
                      </th>
                      <td className="px-3.5 py-2 font-semibold text-[#0F2942]">
                        {application.companyOrOrgName}
                      </td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-3.5 py-2 font-semibold text-slate-700">
                        Pemohon / Penanggung Jawab
                      </th>
                      <td className="px-3.5 py-2 text-slate-800">
                        {application.applicantName} ({application.applicantRole})
                      </td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-3.5 py-2 font-semibold text-slate-700">
                        Wilayah Kecamatan
                      </th>
                      <td className="px-3.5 py-2 text-slate-800">
                        Kecamatan {application.kecamatan}, Kabupaten Mesuji · {application.address}
                      </td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-3.5 py-2 font-semibold text-slate-700">
                        Jumlah Pekerja Tercakup
                      </th>
                      <td className="px-3.5 py-2 font-mono text-slate-800 tabular-nums">
                        {application.workerCount} Orang ({application.sector})
                      </td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-3.5 py-2 font-semibold text-slate-700">
                        Dasar Hukum
                      </th>
                      <td className="px-3.5 py-2 text-slate-800">{serviceInfo.legalBasis}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-slate-800 sm:text-[13px]">
                Demikian Surat Tanda Bukti Pencatatan/Pengesahan ini diterbitkan untuk dipergunakan sebagaimana mestinya sesuai ketentuan ketenagakerjaan yang berlaku.
              </p>

              {/* Signature Block — Permendagri Nomor 1 Tahun 2023 (50%-55% from left margin, left-aligned inside right column) */}
              <div className="mt-12 break-inside-avoid sm:ml-[50%] sm:w-[50%]">
                <div className="text-left text-xs leading-snug text-[#0F2942] sm:text-[13px]">
                  {/* 1. Baris Tempat & Tanggal Terbit */}
                  <p>Mesuji, {issuedDate}</p>

                  {/* 2. Baris Nama Jabatan Pejabat Penanda Tangan */}
                  <div className="mt-1 font-semibold leading-snug">
                    {effectiveLines.map((line, index) => (
                      <p key={`${line}-${index}`}>
                        {formatPositionLine(line, index === effectiveLines.length - 1)}
                      </p>
                    ))}
                  </div>

                  {/* 3. Area Spesimen Tanda Tangan / QR Code TTE (± 3-4 baris) */}
                  <div className="my-3 py-2">
                    {signatureMethod === 'image_only' ? (
                      <div className="flex min-h-[76px] items-center justify-start py-1">
                        {signatureImageDataUrl ? (
                          <img
                            src={signatureImageDataUrl}
                            alt={`Spesimen Tanda Tangan ${fullName}`}
                            style={{
                              height: `${Math.round(76 * (signatureImageScale / 100))}px`,
                              mixBlendMode: 'multiply',
                            }}
                            className="w-auto max-w-full object-contain"
                          />
                        ) : (
                          <p className="text-[11px] italic text-amber-700 print:hidden">
                            Gambar spesimen tanda tangan belum diunggah. Klik "Atur Pejabat Penanda Tangan" untuk mengunggah gambar.
                          </p>
                        )}
                      </div>
                    ) : signatureMethod === 'qr_and_image' ? (
                      <div>
                        <div className="flex flex-wrap items-center justify-start gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenValidation?.(application.registrationNumber, verificationCode)
                            }
                            title="Klik QR Code untuk simulasi pemindaian validasi"
                            className="shrink-0 cursor-pointer rounded border border-slate-200 bg-white p-1 transition-all hover:border-[#1E6091] hover:ring-2 hover:ring-[#1E6091]/20 print:border-slate-200 print:ring-0"
                          >
                            {qrDataUrl ? (
                              <img
                                src={qrDataUrl}
                                alt={`QR TTE ${application.registrationNumber}`}
                                className="h-16 w-16"
                              />
                            ) : (
                              <div className="flex h-16 w-16 items-center justify-center bg-slate-100 text-[10px] text-slate-500">
                                QR TTE
                              </div>
                            )}
                          </button>

                          {signatureImageDataUrl ? (
                            <img
                              src={signatureImageDataUrl}
                              alt={`Spesimen Tanda Tangan ${fullName}`}
                              style={{
                                height: `${Math.round(70 * (signatureImageScale / 100))}px`,
                                mixBlendMode: 'multiply',
                              }}
                              className="w-auto max-w-[190px] object-contain"
                            />
                          ) : (
                            <div className="text-left">
                              <p className="text-[10px] font-semibold italic text-slate-700">
                                Ditandatangani secara elektronik
                              </p>
                              <p className="mt-0.5 font-mono text-[10px] font-medium text-[#1E6091]">
                                {verificationCode}
                              </p>
                            </div>
                          )}
                        </div>
                        <p className="mt-1 font-mono text-[10px] text-slate-600">
                          TTE: {verificationCode}
                        </p>
                        {onOpenValidation && (
                          <div className="mt-1 print:hidden">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenValidation(application.registrationNumber, verificationCode)
                              }
                              className="text-[10px] font-medium text-[#1E6091] underline underline-offset-2 hover:text-[#0F2942]"
                            >
                              Klik QR Code untuk simulasi pemindaian validasi
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenValidation?.(application.registrationNumber, verificationCode)
                            }
                            title="Klik QR Code untuk simulasi pemindaian validasi"
                            className="group shrink-0 cursor-pointer rounded border border-slate-200 bg-white p-1.5 transition-all hover:border-[#1E6091] hover:ring-2 hover:ring-[#1E6091]/20 print:border-slate-200 print:ring-0"
                          >
                            {qrDataUrl ? (
                              <img
                                src={qrDataUrl}
                                alt={`QR TTE ${application.registrationNumber}`}
                                className="h-20 w-20"
                              />
                            ) : (
                              <div className="flex h-20 w-20 items-center justify-center bg-slate-100 text-[10px] text-slate-500">
                                QR TTE
                              </div>
                            )}
                          </button>
                          <div className="text-left">
                            <p className="text-[10px] font-semibold italic text-slate-700">
                              Ditandatangani secara elektronik
                            </p>
                            <p className="mt-0.5 font-mono text-[10px] font-medium text-[#1E6091]">
                              {verificationCode}
                            </p>
                          </div>
                        </div>
                        {onOpenValidation && (
                          <div className="mt-1.5 text-center print:hidden">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenValidation(application.registrationNumber, verificationCode)
                              }
                              className="text-[10px] font-medium text-[#1E6091] underline underline-offset-2 hover:text-[#0F2942]"
                            >
                              Klik QR Code untuk simulasi pemindaian validasi
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 4. Baris Nama Lengkap & Gelar Pejabat (Cetak tebal, huruf kapital, tanpa garis bawah) */}
                  <p className="font-bold text-[#0F2942] tracking-wide">
                    {fullName.trim() || DEFAULT_CERTIFICATE_SIGNER.fullName}
                  </p>

                  {/* 5. Baris Pangkat / Golongan & NIP (tanpa titik setelah kata NIP) */}
                  {rank.trim() && <p className="mt-0.5 text-slate-800">{rank.trim()}</p>}
                  {formatCleanNip(nip) && (
                    <p className="mt-0.5 font-mono text-xs text-slate-800 tabular-nums">
                      {formatCleanNip(nip)}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Validasi Elektronik (Bagian paling bawah kiri halaman, 8-9 pt) */}
            <div className="mt-10 flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 pt-3">
              <p className="max-w-xl text-[8.5pt] leading-snug text-slate-600">
                Dokumen ini telah ditandatangani secara elektronik menggunakan sistem SIMPATI-HI Disnakertrans Kabupaten Mesuji. Keaslian dokumen dapat dipindai melalui QR Code di atas.
              </p>
              <button
                type="button"
                onClick={handleCopyValidationCode}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#1E6091] hover:underline print:hidden"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>Kode disalin</span>
                  </>
                ) : (
                  <span>Salin kode verifikasi</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
