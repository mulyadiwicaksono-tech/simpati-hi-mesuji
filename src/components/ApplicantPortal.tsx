import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FilePlus2,
  FileSignature,
  FileText,
  FolderOpen,
  QrCode,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { KECAMATAN_LIST, SERVICE_CATALOG } from '../data/simpatiData';
import { CreateApplicationPayload } from '../hooks/useSimpatiStore';
import {
  KecamatanMesuji,
  ServiceApplication,
  ServiceCode,
} from '../types/simpati';
import { formatTanggalIndonesia, getServiceInfo } from '../utils/formatters';
import { readSignatureImageFile } from '../utils/imageUpload';
import { StatusBadge } from './StatusBadge';

interface ApplicantPortalProps {
  applications: ServiceApplication[];
  initialTab?: 'riwayat' | 'ajukan';
  preselectedService?: ServiceCode;
  onCreateApplication: (payload: CreateApplicationPayload) => ServiceApplication;
  onResubmitRevision: (appId: string, fileName: string, note: string) => void;
  onViewCertificate: (app: ServiceApplication) => void;
  onViewPkwtAgreement?: (app: ServiceApplication) => void;
  onSubmitIkm: (entry: {
    respondentName: string;
    serviceCode: ServiceCode;
    prosedur: number;
    kecepatan: number;
    kompetensi: number;
    saranaDigital: number;
    comment: string;
  }) => void;
}

export function ApplicantPortal({
  applications,
  initialTab = 'riwayat',
  preselectedService = 'PP',
  onCreateApplication,
  onResubmitRevision,
  onViewCertificate,
  onViewPkwtAgreement,
  onSubmitIkm,
}: ApplicantPortalProps) {
  const [activeTab, setActiveTab] = useState<'riwayat' | 'ajukan'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('SEMUA');

  // Form states
  const [serviceCode, setServiceCode] = useState<ServiceCode>(preselectedService);
  const [applicantType, setApplicantType] = useState<'Perusahaan' | 'Serikat Pekerja' | 'Pekerja'>(
    'Perusahaan'
  );
  const [companyOrOrgName, setCompanyOrOrgName] = useState('');
  const [applicantName, setApplicantName] = useState('');
  const [applicantRole, setApplicantRole] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [kecamatan, setKecamatan] = useState<KecamatanMesuji>('Simpang Pematang');
  const [address, setAddress] = useState('');
  const [sector, setSector] = useState('Perkebunan & Pengolahan Kelapa Sawit');
  const [workerCount, setWorkerCount] = useState<number>(50);
  const [summaryNote, setSummaryNote] = useState('');
  const [attachedDocs, setAttachedDocs] = useState<Record<number, { name: string; sizeLabel: string }>>({});
  const [formError, setFormError] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState<ServiceApplication | null>(null);

  // PKWT specific party & signature states
  const [pkwtAgreementDate, setPkwtAgreementDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [pkwtAgreementLocation, setPkwtAgreementLocation] = useState('');
  const [pkwtEmployerName, setPkwtEmployerName] = useState('');
  const [pkwtEmployerRole, setPkwtEmployerRole] = useState('');
  const [pkwtEmployerSigUrl, setPkwtEmployerSigUrl] = useState<string | undefined>(undefined);
  const [pkwtWorkerName, setPkwtWorkerName] = useState('');
  const [pkwtWorkerSigUrl, setPkwtWorkerSigUrl] = useState<string | undefined>(undefined);
  const [pkwtJobPosition, setPkwtJobPosition] = useState('');
  const [pkwtDuration, setPkwtDuration] = useState('12 (Dua Belas) Bulan');
  const [pkwtUploadError, setPkwtUploadError] = useState('');

  // Revision modal / drawer state
  const [revisionTarget, setRevisionTarget] = useState<ServiceApplication | null>(null);
  const [revisionFileName, setRevisionFileName] = useState('');
  const [revisionApplicantNote, setRevisionApplicantNote] = useState('');

  // Quick IKM survey modal state
  const [ikmTarget, setIkmTarget] = useState<ServiceApplication | null>(null);
  const [ikmRatings, setIkmRatings] = useState({
    prosedur: 4,
    kecepatan: 4,
    kompetensi: 4,
    saranaDigital: 4,
  });
  const [ikmComment, setIkmComment] = useState('');
  const [ikmThankYou, setIkmThankYou] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setServiceCode(preselectedService);
    setAttachedDocs({});
  }, [preselectedService]);

  const currentServiceInfo = getServiceInfo(serviceCode);

  const handleFileChange = (index: number, fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];
    const sizeKb = Math.max(120, Math.round(file.size / 1024));
    setAttachedDocs((prev) => ({
      ...prev,
      [index]: {
        name: file.name,
        sizeLabel: sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`,
      },
    }));
  };

  const handleAttachSamplePdf = (index: number, label: string) => {
    const slug = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 28);
    setAttachedDocs((prev) => ({
      ...prev,
      [index]: {
        name: `${slug}_${serviceCode.toLowerCase()}.pdf`,
        sizeLabel: `${380 + index * 140} KB`,
      },
    }));
  };

  const handleAttachAllSamples = () => {
    const next: Record<number, { name: string; sizeLabel: string }> = {};
    currentServiceInfo.requiredDocuments.forEach((req, idx) => {
      const slug = req
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .slice(0, 28);
      next[idx] = {
        name: `${slug}_${serviceCode.toLowerCase()}.pdf`,
        sizeLabel: `${420 + idx * 125} KB`,
      };
    });
    setAttachedDocs(next);
  };

  const handlePkwtSignatureUpload = async (
    party: 'employer' | 'worker',
    fileList: FileList | null
  ) => {
    if (!fileList || fileList.length === 0) return;
    setPkwtUploadError('');
    try {
      const dataUrl = await readSignatureImageFile(fileList[0]);
      if (party === 'employer') {
        setPkwtEmployerSigUrl(dataUrl);
      } else {
        setPkwtWorkerSigUrl(dataUrl);
      }
    } catch (err) {
      setPkwtUploadError(
        err instanceof Error ? err.message : 'Gagal memuat berkas gambar tanda tangan.'
      );
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!companyOrOrgName.trim() || !applicantName.trim() || !phone.trim() || !address.trim()) {
      setFormError('Mohon lengkapi nama perusahaan/lembaga, nama pemohon, nomor telepon, dan alamat.');
      return;
    }

    if (serviceCode === 'PKWT' && !pkwtWorkerName.trim()) {
      setFormError(
        'Untuk layanan PKWT, harap lengkapi Nama Lengkap Penerima Kerja (Pekerja) pada kolom Penanda Tangan Para Pihak.'
      );
      return;
    }

    const requiredCount = currentServiceInfo.requiredDocuments.length;
    const uploadedCount = Object.keys(attachedDocs).length;
    if (uploadedCount < requiredCount) {
      setFormError(
        `Harap unggah seluruh ${requiredCount} dokumen persyaratan PDF (atau gunakan tombol Lampirkan Semua Contoh PDF untuk simulasi cepat).`
      );
      return;
    }

    const files = currentServiceInfo.requiredDocuments.map((reqLabel, idx) => ({
      name: attachedDocs[idx].name,
      requirementLabel: reqLabel,
      sizeLabel: attachedDocs[idx].sizeLabel,
    }));

    const created = onCreateApplication({
      serviceCode,
      applicantType,
      companyOrOrgName: companyOrOrgName.trim(),
      applicantName: applicantName.trim(),
      applicantRole: applicantRole.trim() || 'Perwakilan Pemohon',
      phone: phone.trim(),
      email: email.trim() || 'pemohon@mesujikab.go.id',
      kecamatan,
      address: address.trim(),
      sector: sector.trim() || 'Perkebunan & Industri',
      workerCount: Number(workerCount) || 1,
      summaryNote:
        summaryNote.trim() ||
        `Pengajuan ${currentServiceInfo.title} wilayah Kecamatan ${kecamatan}.`,
      ...(serviceCode === 'PKWT'
        ? {
            pkwtAgreement: {
              agreementDate: pkwtAgreementDate || new Date().toISOString().slice(0, 10),
              agreementLocation:
                pkwtAgreementLocation.trim() || `${kecamatan}, Kabupaten Mesuji`,
              employerSignerName: pkwtEmployerName.trim() || applicantName.trim(),
              employerSignerRole:
                pkwtEmployerRole.trim() || applicantRole.trim() || 'Pimpinan / HRD',
              employerSignatureDataUrl: pkwtEmployerSigUrl,
              workerSignerName: pkwtWorkerName.trim(),
              workerSignatureDataUrl: pkwtWorkerSigUrl,
              jobPosition: pkwtJobPosition.trim() || 'Tenaga Operasional / Pelaksana',
              contractDurationLabel: pkwtDuration.trim() || '12 (Dua Belas) Bulan',
            },
          }
        : {}),
      files,
    });

    setSubmittedSuccess(created);
    setCompanyOrOrgName('');
    setApplicantName('');
    setApplicantRole('');
    setPhone('');
    setEmail('');
    setAddress('');
    setSummaryNote('');
    setAttachedDocs({});
    setPkwtAgreementLocation('');
    setPkwtEmployerName('');
    setPkwtEmployerRole('');
    setPkwtEmployerSigUrl(undefined);
    setPkwtWorkerName('');
    setPkwtWorkerSigUrl(undefined);
    setPkwtJobPosition('');
    setPkwtUploadError('');
  };

  const handleRevisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisionTarget) return;
    const fileToSend =
      revisionFileName.trim() ||
      `Perbaikan_${revisionTarget.registrationNumber}.pdf`;
    onResubmitRevision(revisionTarget.id, fileToSend, revisionApplicantNote.trim());
    setRevisionTarget(null);
    setRevisionFileName('');
    setRevisionApplicantNote('');
  };

  const handleIkmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ikmTarget) return;
    onSubmitIkm({
      respondentName: `${ikmTarget.applicantName} (${ikmTarget.companyOrOrgName})`,
      serviceCode: ikmTarget.serviceCode,
      ...ikmRatings,
      comment:
        ikmComment.trim() || 'Pelayanan administrasi hubungan industrial berjalan baik dan transparan.',
    });
    setIkmTarget(null);
    setIkmComment('');
    setIkmThankYou(true);
    setTimeout(() => setIkmThankYou(false), 3500);
  };

  const filteredApplications = applications.filter((app) => {
    const matchesStatus = statusFilter === 'SEMUA' || app.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      app.registrationNumber.toLowerCase().includes(q) ||
      app.companyOrOrgName.toLowerCase().includes(q) ||
      app.applicantName.toLowerCase().includes(q) ||
      app.kecamatan.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Portal Header & Mode Switch */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold text-[#1E6091]">
            Portal Pemohon · Perusahaan, Serikat Pekerja &amp; Pekerja Kabupaten Mesuji
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0F2942] sm:text-3xl">
            Pengajuan Layanan &amp; Riwayat Permohonan
          </h1>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('riwayat');
              setSubmittedSuccess(null);
            }}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'riwayat'
                ? 'bg-white text-[#0F2942] shadow-xs'
                : 'text-slate-600 hover:text-[#0F2942]'
            }`}
          >
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
            <span>Riwayat Permohonan ({applications.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('ajukan');
              setSubmittedSuccess(null);
            }}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'ajukan'
                ? 'bg-[#0F2942] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#0F2942]'
            }`}
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            <span>Ajukan Layanan Baru</span>
          </button>
        </div>
      </div>

      {ikmThankYou && (
        <div className="mb-6 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              Terima kasih! Penilaian Survei IKM Anda telah tersimpan dan memperbarui skor real-time di Dasbor Pimpinan.
            </span>
          </div>
        </div>
      )}

      {activeTab === 'ajukan' ? (
        <div className="space-y-6">
          {submittedSuccess && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-emerald-800">
                    Pengajuan Berhasil Dikirim
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#0F2942]">
                    Nomor Registrasi:{' '}
                    <span className="font-mono text-[#1E6091]">
                      {submittedSuccess.registrationNumber}
                    </span>
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-700">
                    Permohonan untuk <strong>{submittedSuccess.companyOrOrgName}</strong> telah masuk ke antrean Verifikator Bidang HI Disnakertrans Kabupaten Mesuji.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {submittedSuccess.serviceCode === 'PKWT' && onViewPkwtAgreement && (
                    <button
                      type="button"
                      onClick={() => onViewPkwtAgreement(submittedSuccess)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E6091] bg-white px-4 py-2 text-xs font-semibold text-[#1E6091] hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <FileSignature className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pratinjau / Cetak Perjanjian PKWT</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('riwayat')}
                    className="rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E6091] whitespace-nowrap shrink-0"
                  >
                    Lihat di Riwayat Permohonan
                  </button>
                </div>
              </div>
            </div>
          )}

          <form
            onSubmit={handleSubmitForm}
            className="grid grid-cols-1 gap-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12"
          >
            {/* Left Column: Service & Company Identity */}
            <div className="space-y-5 lg:col-span-7">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2942]">
                  1. Pilih Layanan &amp; Identitas Pemohon
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Isi data perusahaan atau serikat pekerja sesuai domisili usaha di Kabupaten Mesuji.
                </p>
              </div>

              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="service-select" className="block text-xs font-semibold text-slate-700">
                    Jenis Layanan Hubungan Industrial
                  </label>
                  <select
                    id="service-select"
                    value={serviceCode}
                    onChange={(e) => {
                      setServiceCode(e.target.value as ServiceCode);
                      setAttachedDocs({});
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  >
                    {SERVICE_CATALOG.map((srv) => (
                      <option key={srv.code} value={srv.code}>
                        {srv.title} (SLA {srv.slaDays} Hari Kerja)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="applicant-type" className="block text-xs font-semibold text-slate-700">
                    Kategori Pemohon
                  </label>
                  <select
                    id="applicant-type"
                    value={applicantType}
                    onChange={(e) =>
                      setApplicantType(
                        e.target.value as 'Perusahaan' | 'Serikat Pekerja' | 'Pekerja'
                      )
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  >
                    <option value="Perusahaan">Perusahaan (HRD / Manajemen)</option>
                    <option value="Serikat Pekerja">Pengurus Serikat Pekerja / Buruh</option>
                    <option value="Pekerja">Pekerja / Perwakilan Pekerja</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="kecamatan-select" className="block text-xs font-semibold text-slate-700">
                    Kecamatan (Kabupaten Mesuji)
                  </label>
                  <select
                    id="kecamatan-select"
                    value={kecamatan}
                    onChange={(e) => setKecamatan(e.target.value as KecamatanMesuji)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  >
                    {KECAMATAN_LIST.map((kec) => (
                      <option key={kec} value={kec}>
                        Kec. {kec}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="company-name" className="block text-xs font-semibold text-slate-700">
                    Nama Perusahaan / Serikat Pekerja / Pelapor
                  </label>
                  <input
                    id="company-name"
                    type="text"
                    required
                    value={companyOrOrgName}
                    onChange={(e) => setCompanyOrOrgName(e.target.value)}
                    placeholder="Contoh: PT Sawit Makmur Mesuji"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="applicant-name" className="block text-xs font-semibold text-slate-700">
                    Nama Lengkap Penanggung Jawab
                  </label>
                  <input
                    id="applicant-name"
                    type="text"
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="Contoh: Rudi Hartono, S.H."
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="applicant-role" className="block text-xs font-semibold text-slate-700">
                    Jabatan / Peran
                  </label>
                  <input
                    id="applicant-role"
                    type="text"
                    value={applicantRole}
                    onChange={(e) => setApplicantRole(e.target.value)}
                    placeholder="Contoh: Manager HRD / Ketua PUK"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="applicant-phone" className="block text-xs font-semibold text-slate-700">
                    Nomor Telepon / WhatsApp Aktif
                  </label>
                  <input
                    id="applicant-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="applicant-email" className="block text-xs font-semibold text-slate-700">
                    Alamat Pos-el (Email)
                  </label>
                  <input
                    id="applicant-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="hrd@perusahaan.co.id"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="sector-input" className="block text-xs font-semibold text-slate-700">
                    Sektor Usaha
                  </label>
                  <input
                    id="sector-input"
                    type="text"
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    placeholder="Perkebunan / Pabrik / Jasa"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="worker-count" className="block text-xs font-semibold text-slate-700">
                    Jumlah Pekerja Tercakup (Orang)
                  </label>
                  <input
                    id="worker-count"
                    type="number"
                    min={1}
                    value={workerCount}
                    onChange={(e) => setWorkerCount(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#0F2942] tabular-nums focus:border-[#1E6091] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="address-input" className="block text-xs font-semibold text-slate-700">
                    Alamat Lengkap Lokasi Usaha / Domisili
                  </label>
                  <input
                    id="address-input"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Contoh: Desa Wiralaga Mulya, Kec. Mesuji, Kab. Mesuji"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="summary-note" className="block text-xs font-semibold text-slate-700">
                    Keterangan Ringkas Permohonan
                  </label>
                  <textarea
                    id="summary-note"
                    rows={2}
                    value={summaryNote}
                    onChange={(e) => setSummaryNote(e.target.value)}
                    placeholder="Jelaskan ringkas maksud permohonan (mis. Pengesahan PP baru periode 2026–2028)..."
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  />
                </div>
              </div>

              {serviceCode === 'PKWT' && (
                <div className="mt-6 space-y-4 rounded-xl border border-[#1E6091]/25 bg-slate-50/80 p-4 sm:p-5">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0F2942]">
                      3. Data &amp; Spesimen Tanda Tangan Para Pihak (PKWT)
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Isi identitas penanda tangan Pihak Pertama (Pemberi Kerja) &amp; Pihak Kedua (Penerima Kerja) beserta spesimen tanda tangan untuk pratinjau cetak dokumen Perjanjian Kerja.
                    </p>
                  </div>

                  {pkwtUploadError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                      {pkwtUploadError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="pkwt-location" className="block text-xs font-semibold text-slate-700">
                        Tempat Pembuatan Perjanjian
                      </label>
                      <input
                        id="pkwt-location"
                        type="text"
                        value={pkwtAgreementLocation}
                        onChange={(e) => setPkwtAgreementLocation(e.target.value)}
                        placeholder={`Contoh: ${kecamatan}, Kabupaten Mesuji`}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="pkwt-date" className="block text-xs font-semibold text-slate-700">
                        Tanggal Pembuatan Perjanjian
                      </label>
                      <input
                        id="pkwt-date"
                        type="date"
                        value={pkwtAgreementDate}
                        onChange={(e) => setPkwtAgreementDate(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="pkwt-job" className="block text-xs font-semibold text-slate-700">
                        Jabatan / Posisi Pekerja
                      </label>
                      <input
                        id="pkwt-job"
                        type="text"
                        value={pkwtJobPosition}
                        onChange={(e) => setPkwtJobPosition(e.target.value)}
                        placeholder="Contoh: Operator Pabrik / Staf Lapangan"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="pkwt-duration" className="block text-xs font-semibold text-slate-700">
                        Jangka Waktu Kontrak PKWT
                      </label>
                      <input
                        id="pkwt-duration"
                        type="text"
                        value={pkwtDuration}
                        onChange={(e) => setPkwtDuration(e.target.value)}
                        placeholder="Contoh: 12 (Dua Belas) Bulan"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Pihak Pertama — Pemberi Kerja */}
                    <div className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-3.5">
                      <p className="text-xs font-bold text-[#0F2942]">
                        PIHAK PERTAMA (PEMBERI KERJA)
                      </p>
                      <div>
                        <label htmlFor="pkwt-employer-name" className="block text-[11px] font-semibold text-slate-700">
                          Nama Penanda Tangan Perusahaan
                        </label>
                        <input
                          id="pkwt-employer-name"
                          type="text"
                          value={pkwtEmployerName}
                          onChange={(e) => setPkwtEmployerName(e.target.value)}
                          placeholder={applicantName || 'Nama Pimpinan / Manager HRD'}
                          className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="pkwt-employer-role" className="block text-[11px] font-semibold text-slate-700">
                          Jabatan Penanda Tangan Pemberi Kerja
                        </label>
                        <input
                          id="pkwt-employer-role"
                          type="text"
                          value={pkwtEmployerRole}
                          onChange={(e) => setPkwtEmployerRole(e.target.value)}
                          placeholder={applicantRole || 'Contoh: Manager HRD'}
                          className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                        />
                      </div>

                      <div className="pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#1E6091]/35 bg-[#1E6091]/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#1E6091] hover:bg-[#1E6091]/10">
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {pkwtEmployerSigUrl
                                ? 'Ganti TTD & Stempel'
                                : 'Unggah TTD & Stempel Perusahaan'}
                            </span>
                            <input
                              type="file"
                              accept="image/png, image/jpeg"
                              className="sr-only"
                              onChange={(e) =>
                                handlePkwtSignatureUpload('employer', e.target.files)
                              }
                            />
                          </label>
                          {pkwtEmployerSigUrl && (
                            <button
                              type="button"
                              onClick={() => setPkwtEmployerSigUrl(undefined)}
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>
                        {pkwtEmployerSigUrl && (
                          <div className="mt-2 flex h-14 items-center justify-center rounded border border-slate-200 bg-slate-50 p-1.5">
                            <img
                              src={pkwtEmployerSigUrl}
                              alt="Pratinjau Tanda Tangan Pemberi Kerja"
                              style={{ mixBlendMode: 'multiply' }}
                              className="max-h-11 w-auto object-contain"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Pihak Kedua — Penerima Kerja */}
                    <div className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-3.5">
                      <p className="text-xs font-bold text-[#0F2942]">
                        PIHAK KEDUA (PENERIMA KERJA)
                      </p>
                      <div>
                        <label htmlFor="pkwt-worker-name" className="block text-[11px] font-semibold text-slate-700">
                          Nama Lengkap Pekerja (Penerima Kerja)
                        </label>
                        <input
                          id="pkwt-worker-name"
                          type="text"
                          value={pkwtWorkerName}
                          onChange={(e) => setPkwtWorkerName(e.target.value)}
                          placeholder="Contoh: Andi Saputra"
                          className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                        />
                      </div>
                      <p className="text-[11px] leading-snug text-slate-500">
                        Kolom tanda tangan Pihak Kedua pada dokumen cetak otomatis dilengkapi kotak indikator <em>Meterai Rp10.000</em>.
                      </p>

                      <div className="pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#1E6091]/35 bg-[#1E6091]/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#1E6091] hover:bg-[#1E6091]/10">
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {pkwtWorkerSigUrl
                                ? 'Ganti TTD Pekerja'
                                : 'Unggah TTD Pekerja (PNG/JPG)'}
                            </span>
                            <input
                              type="file"
                              accept="image/png, image/jpeg"
                              className="sr-only"
                              onChange={(e) =>
                                handlePkwtSignatureUpload('worker', e.target.files)
                              }
                            />
                          </label>
                          {pkwtWorkerSigUrl && (
                            <button
                              type="button"
                              onClick={() => setPkwtWorkerSigUrl(undefined)}
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>
                        {pkwtWorkerSigUrl && (
                          <div className="mt-2 flex h-14 items-center justify-center rounded border border-slate-200 bg-slate-50 p-1.5">
                            <img
                              src={pkwtWorkerSigUrl}
                              alt="Pratinjau Tanda Tangan Pekerja"
                              style={{ mixBlendMode: 'multiply' }}
                              className="max-h-11 w-auto object-contain"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Simulated PDF Upload Checklist */}
            <div className="flex flex-col justify-between space-y-6 border-t border-slate-200 pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0F2942]">
                      2. Unggah Dokumen Persyaratan
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Format PDF (simulasi upload file atau gunakan contoh PDF).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAttachAllSamples}
                    className="rounded-md border border-[#1E6091]/30 bg-[#1E6091]/5 px-2.5 py-1.5 text-xs font-semibold text-[#1E6091] hover:bg-[#1E6091]/10 whitespace-nowrap shrink-0"
                  >
                    Lampirkan Semua Contoh PDF
                  </button>
                </div>

                <div className="space-y-3">
                  {currentServiceInfo.requiredDocuments.map((reqLabel, idx) => {
                    const attached = attachedDocs[idx];
                    return (
                      <div
                        key={reqLabel}
                        className={`rounded-lg border p-3.5 ${
                          attached
                            ? 'border-emerald-200 bg-emerald-50/50'
                            : 'border-slate-200 bg-slate-50/60'
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#0F2942]">
                          {idx + 1}. {reqLabel}
                        </p>

                        {attached ? (
                          <div className="mt-2 flex items-center justify-between gap-2 rounded border border-emerald-200 bg-white px-2.5 py-1.5 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="h-3.5 w-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                              <span className="truncate font-mono text-emerald-900">
                                {attached.name}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-slate-500 shrink-0">
                              {attached.sizeLabel}
                            </span>
                          </div>
                        ) : (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F2942] hover:bg-slate-50">
                              <Upload className="h-3.5 w-3.5 text-[#1E6091]" aria-hidden="true" />
                              <span>Pilih File PDF</span>
                              <input
                                type="file"
                                accept=".pdf,application/pdf"
                                className="sr-only"
                                onChange={(e) => handleFileChange(idx, e.target.files)}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleAttachSamplePdf(idx, reqLabel)}
                              className="text-xs font-medium text-[#1E6091] hover:underline"
                            >
                              + Contoh PDF
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#0F2942] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1E6091]"
                >
                  Kirim Permohonan &amp; Terbitkan Nomor Registrasi
                </button>
                <p className="mt-2 text-center text-[11px] text-slate-500">
                  Nomor registrasi unik otomatis dibuat dan langsung terhubung ke Verifikator Bidang HI.
                </p>
              </div>
            </div>
          </form>
        </div>
      ) : (
        /* Riwayat Permohonan Saya */
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari no. registrasi / perusahaan..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-xs text-[#0F2942] focus:border-[#1E6091] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                'SEMUA',
                'Diterima',
                'Verifikasi Administrasi',
                'Perbaikan Berkas',
                'Telaah & Mediasi Substansi',
                'Selesai / Terbit',
              ].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    statusFilter === st
                      ? 'bg-[#0F2942] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-[#0F2942]'
                  }`}
                >
                  {st === 'SEMUA' ? 'Semua Status' : st}
                </button>
              ))}
            </div>
          </div>

          {/* Applications Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {filteredApplications.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <FolderOpen className="mb-3 h-10 w-10 text-slate-400" aria-hidden="true" />
                {applications.length === 0 ? (
                  <p className="max-w-md text-sm font-medium text-slate-600">
                    Belum ada data permohonan masuk. Silakan ajukan permohonan baru melalui menu Pengajuan Layanan.
                  </p>
                ) : (
                  <>
                    <p className="text-sm font-semibold text-[#0F2942]">
                      Belum ada permohonan yang sesuai filter
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ubah kata kunci pencarian atau ajukan layanan hubungan industrial baru.
                    </p>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab('ajukan')}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E6091]"
                >
                  <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ajukan Layanan Baru</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3.5">No. Registrasi</th>
                      <th className="px-4 py-3.5">Perusahaan / Pemohon</th>
                      <th className="px-4 py-3.5">Layanan &amp; Kecamatan</th>
                      <th className="px-4 py-3.5">Tanggal Masuk</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5 text-right">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredApplications.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 align-top">
                          <span className="font-mono text-xs font-semibold text-[#1E6091] tabular-nums whitespace-nowrap">
                            {app.registrationNumber}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <p className="font-semibold text-[#0F2942]">{app.companyOrOrgName}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {app.applicantName} · {app.workerCount} Pekerja
                          </p>
                          {app.status === 'Perbaikan Berkas' && app.revisionNote && (
                            <p className="mt-2 rounded border border-[#D97706]/35 bg-[#D97706]/5 px-2.5 py-1.5 text-xs text-[#B45309]">
                              <strong>Catatan Revisi:</strong> {app.revisionNote}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <p className="text-xs font-semibold text-[#0F2942]">
                            {getServiceInfo(app.serviceCode).shortTitle}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">Kec. {app.kecamatan}</p>
                        </td>
                        <td className="px-4 py-3.5 align-top font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                          {formatTanggalIndonesia(app.submittedAt)}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <StatusBadge status={app.status} />
                        </td>
                        <td className="px-4 py-3.5 align-top text-right">
                          <div className="flex flex-wrap justify-end gap-2">
                            {app.serviceCode === 'PKWT' && onViewPkwtAgreement && (
                              <button
                                type="button"
                                onClick={() => onViewPkwtAgreement(app)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[#1E6091]/40 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1E6091] transition-colors hover:bg-[#1E6091]/5 whitespace-nowrap shrink-0"
                              >
                                <FileSignature className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Naskah PKWT</span>
                              </button>
                            )}
                            {app.status === 'Perbaikan Berkas' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRevisionTarget(app);
                                  setRevisionFileName(
                                    `Perbaikan_Berkas_${app.registrationNumber}.pdf`
                                  );
                                }}
                                className="inline-flex items-center gap-1.5 rounded-md bg-[#D97706] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#B45309] whitespace-nowrap shrink-0"
                              >
                                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Unggah Perbaikan</span>
                              </button>
                            )}
                            {app.status === 'Selesai / Terbit' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onViewCertificate(app)}
                                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0F2942] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E6091] whitespace-nowrap shrink-0"
                                >
                                  <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Lihat &amp; Unduh Tanda Bukti</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setIkmTarget(app)}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F2942] hover:bg-slate-50 whitespace-nowrap shrink-0"
                                >
                                  <Star className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                                  <span>Nilai Layanan</span>
                                </button>
                              </>
                            )}
                            {(app.status === 'Diterima' ||
                              app.status === 'Verifikasi Administrasi' ||
                              app.status === 'Telaah & Mediasi Substansi') && (
                              <span className="text-xs text-slate-500 whitespace-nowrap self-center">
                                {app.status === 'Telaah & Mediasi Substansi'
                                  ? 'Ditelaah Mediator HI'
                                  : 'Diproses Petugas HI'}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Revision Re-upload Modal */}
      {revisionTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleRevisionSubmit}
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-[#D97706] shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2942]">
                  Unggah Ulang Dokumen Perbaikan
                </h2>
                <p className="mt-0.5 font-mono text-xs text-[#1E6091]">
                  {revisionTarget.registrationNumber} · {revisionTarget.companyOrOrgName}
                </p>
              </div>
            </div>

            {revisionTarget.revisionNote && (
              <div className="mt-4 rounded-lg border border-[#D97706]/35 bg-[#D97706]/5 p-3.5 text-xs leading-relaxed text-[#92400E]">
                <strong>Catatan Verifikator:</strong> {revisionTarget.revisionNote}
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Lampiran Dokumen Perbaikan (PDF)
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="text"
                    value={revisionFileName}
                    onChange={(e) => setRevisionFileName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                  />
                  <label className="cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-100 whitespace-nowrap shrink-0">
                    Pilih PDF
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setRevisionFileName(f.name);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Keterangan Perbaikan untuk Verifikator
                </label>
                <textarea
                  rows={2}
                  value={revisionApplicantNote}
                  onChange={(e) => setRevisionApplicantNote(e.target.value)}
                  placeholder="Contoh: Telah diunggah ulang scan dokumen bertanda tangan basah dan stempel resmi."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevisionTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E6091]"
              >
                Kirim Dokumen Perbaikan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick IKM Rating Modal */}
      {ikmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleIkmSubmit}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h2 className="font-display text-lg font-bold text-[#0F2942]">
              Survei Kepuasan Masyarakat (IKM)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Penilaian atas layanan {getServiceInfo(ikmTarget.serviceCode).shortTitle} ({ikmTarget.registrationNumber})
            </p>

            <div className="mt-4 space-y-3">
              {(
                [
                  ['prosedur', 'Kejelasan & Kemudahan Prosedur'],
                  ['kecepatan', 'Kecepatan Waktu Penyelesaian'],
                  ['kompetensi', 'Kompetensi & Sikap Petugas HI'],
                  ['saranaDigital', 'Kualitas Sistem Digital SIMPATI-HI'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-700">{label}</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setIkmRatings((prev) => ({ ...prev, [key]: val }))}
                        className={`h-7 w-7 rounded border font-mono text-xs font-semibold ${
                          ikmRatings[key] === val
                            ? 'border-[#0F2942] bg-[#0F2942] text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Saran / Apresiasi (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={ikmComment}
                  onChange={(e) => setIkmComment(e.target.value)}
                  placeholder="Tuliskan masukan Anda..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#1E6091] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIkmTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#1E6091] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2942]"
              >
                Kirim Penilaian
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
