import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Eye,
  FileCheck,
  FileSignature,
  FileText,
  FolderOpen,
  History,
  Plus,
  QrCode,
  Save,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { SERVICE_CATALOG } from '../data/simpatiData';
import {
  buildDefaultChecklist,
  buildDefaultSubstanceChecklist,
  DEFAULT_CERTIFICATE_SIGNER,
} from '../hooks/useSimpatiStore';
import {
  ApplicationStatus,
  CertificateSigner,
  DocumentCheckDecision,
  DocumentChecklistItem,
  ServiceApplication,
  ServiceCode,
  SignatureMethod,
  SignerAuthorityType,
  SignerSpecimenProfile,
  SubstanceChecklistItem,
  VerifierOfficer,
} from '../types/simpati';
import { formatTanggalIndonesia, formatWaktuIndonesia, getServiceInfo } from '../utils/formatters';
import { SignatureSettingsControl } from './SignatureSettingsControl';
import { StatusBadge } from './StatusBadge';

interface VerifierDashboardProps {
  applications: ServiceApplication[];
  verifiers: VerifierOfficer[];
  activeVerifier: VerifierOfficer;
  onSelectActiveVerifier: (id: string) => void;
  onAddVerifier: (officer: Omit<VerifierOfficer, 'id'>) => VerifierOfficer;
  onUpdateVerifier: (id: string, patch: Partial<Omit<VerifierOfficer, 'id'>>) => void;
  onToggleVerifierStatus: (id: string) => void;
  onSaveChecklistDraft: (
    appId: string,
    checklist: DocumentChecklistItem[],
    officer: VerifierOfficer,
    generalNote?: string,
    substanceChecklist?: SubstanceChecklistItem[]
  ) => void;
  onReturnForRevision: (
    appId: string,
    officer: VerifierOfficer,
    checklist: DocumentChecklistItem[],
    generalNote?: string
  ) => void;
  onForwardToMediator: (
    appId: string,
    officer: VerifierOfficer,
    checklist: DocumentChecklistItem[],
    generalNote?: string
  ) => void;
  onIssueCertificate: (
    appId: string,
    officer: VerifierOfficer,
    note: string,
    signer?: CertificateSigner,
    substanceChecklist?: SubstanceChecklistItem[]
  ) => void;
  onViewCertificate: (app: ServiceApplication) => void;
  onViewPkwtAgreement?: (app: ServiceApplication) => void;
  signerProfiles: Record<SignerAuthorityType, SignerSpecimenProfile>;
}

export function VerifierDashboard({
  applications,
  verifiers,
  activeVerifier,
  onSelectActiveVerifier,
  onAddVerifier,
  onUpdateVerifier,
  onToggleVerifierStatus,
  onSaveChecklistDraft,
  onReturnForRevision,
  onForwardToMediator,
  onIssueCertificate,
  onViewCertificate,
  onViewPkwtAgreement,
  signerProfiles,
}: VerifierDashboardProps) {
  const [activeTab, setActiveTab] = useState<'antrean' | 'mediator' | 'petugas'>('antrean');
  const [serviceFilter, setServiceFilter] = useState<'SEMUA' | ServiceCode>('SEMUA');
  const [statusFilter, setStatusFilter] = useState<'SEMUA' | ApplicationStatus>('SEMUA');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal pemeriksaan berkas state
  const [inspectedAppId, setInspectedAppId] = useState<string | null>(null);
  const [draftChecklist, setDraftChecklist] = useState<DocumentChecklistItem[]>([]);
  const [draftSubstanceChecklist, setDraftSubstanceChecklist] = useState<SubstanceChecklistItem[]>(
    []
  );
  const [generalNote, setGeneralNote] = useState('');
  const [modalFeedback, setModalFeedback] = useState('');
  const [previewDocName, setPreviewDocName] = useState<string | null>(null);

  // Manajemen Petugas Verifikator state
  const [officerFormOpen, setOfficerFormOpen] = useState(false);
  const [editingOfficer, setEditingOfficer] = useState<VerifierOfficer | null>(null);
  const [officerFullName, setOfficerFullName] = useState('');
  const [officerNip, setOfficerNip] = useState('');
  const [officerPosition, setOfficerPosition] = useState('Staf Verifikator Bidang HI');
  const [officerStatus, setOfficerStatus] = useState<'Aktif' | 'Nonaktif'>('Aktif');
  const [officerFormError, setOfficerFormError] = useState('');

  // Konfigurasi Pejabat Penanda Tangan saat penerbitan
  const [signerAuthority, setSignerAuthority] = useState<SignerAuthorityType>(
    DEFAULT_CERTIFICATE_SIGNER.authorityType
  );
  const [signerPositionText, setSignerPositionText] = useState(
    DEFAULT_CERTIFICATE_SIGNER.positionLines.join('\n')
  );
  const [signerFullName, setSignerFullName] = useState(DEFAULT_CERTIFICATE_SIGNER.fullName);
  const [signerRank, setSignerRank] = useState(DEFAULT_CERTIFICATE_SIGNER.rank);
  const [signerNip, setSignerNip] = useState(DEFAULT_CERTIFICATE_SIGNER.nip);
  const [signatureMethod, setSignatureMethod] = useState<SignatureMethod>('qr_only');
  const [signatureImageDataUrl, setSignatureImageDataUrl] = useState<string | undefined>(undefined);
  const [signatureImageScale, setSignatureImageScale] = useState<number>(100);

  const activeOfficersOnly = verifiers.filter((v) => v.status === 'Aktif');

  const filteredApps = applications.filter((app) => {
    const matchTab =
      activeTab === 'mediator' ? app.status === 'Telaah & Mediasi Substansi' : true;
    const matchService = serviceFilter === 'SEMUA' || app.serviceCode === serviceFilter;
    const matchStatus = statusFilter === 'SEMUA' || app.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      app.registrationNumber.toLowerCase().includes(q) ||
      app.companyOrOrgName.toLowerCase().includes(q) ||
      app.kecamatan.toLowerCase().includes(q) ||
      app.applicantName.toLowerCase().includes(q);
    return matchTab && matchService && matchStatus && matchSearch;
  });

  const inspectedApp = inspectedAppId
    ? applications.find((a) => a.id === inspectedAppId) ?? null
    : null;

  const countByStatus = {
    diterima: applications.filter((a) => a.status === 'Diterima').length,
    verifikasi: applications.filter((a) => a.status === 'Verifikasi Administrasi').length,
    perbaikan: applications.filter((a) => a.status === 'Perbaikan Berkas').length,
    telaah: applications.filter((a) => a.status === 'Telaah & Mediasi Substansi').length,
    selesai: applications.filter((a) => a.status === 'Selesai / Terbit').length,
  };

  const openInspectModal = (app: ServiceApplication) => {
    setInspectedAppId(app.id);
    setDraftChecklist(buildDefaultChecklist(app));
    setDraftSubstanceChecklist(buildDefaultSubstanceChecklist(app));
    const auth: SignerAuthorityType = app.certificateSigner?.authorityType ?? 'an_kepala_dinas';
    const profile = signerProfiles[auth];
    setSignerAuthority(auth);
    setSignerPositionText(
      (app.certificateSigner?.positionLines ?? profile.positionLines).join('\n')
    );
    setSignerFullName(app.certificateSigner?.fullName ?? profile.fullName);
    setSignerRank(app.certificateSigner?.rank ?? profile.rank);
    setSignerNip((app.certificateSigner?.nip ?? profile.nip).replace(/^NIP\.?\s*/i, ''));
    setSignatureMethod(app.certificateSigner?.signatureMethod ?? 'qr_only');
    setSignatureImageDataUrl(
      app.certificateSigner?.signatureImageDataUrl ?? profile.signatureImageDataUrl
    );
    setSignatureImageScale(
      app.certificateSigner?.signatureImageScale ?? profile.signatureImageScale ?? 100
    );
    setGeneralNote('');
    setModalFeedback('');
    setPreviewDocName(null);
  };

  const closeInspectModal = () => {
    setInspectedAppId(null);
    setModalFeedback('');
    setPreviewDocName(null);
  };

  const updateChecklistDecision = (index: number, decision: DocumentCheckDecision) => {
    setDraftChecklist((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, decision } : item))
    );
  };

  const updateChecklistNote = (index: number, note: string) => {
    setDraftChecklist((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, note } : item))
    );
  };

  const toggleSubstanceItem = (id: string) => {
    setDraftSubstanceChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  };

  const checkAllSubstanceItems = () => {
    setDraftSubstanceChecklist((prev) => prev.map((item) => ({ ...item, checked: true })));
  };

  const sesuaiCount = draftChecklist.filter((c) => c.decision === 'Sesuai').length;
  const tidakSesuaiCount = draftChecklist.filter((c) => c.decision === 'Tidak Sesuai').length;
  const hasAnyInvalid = tidakSesuaiCount > 0;
  const allValid = draftChecklist.length > 0 && sesuaiCount === draftChecklist.length;
  const substanceCheckedCount = draftSubstanceChecklist.filter((i) => i.checked).length;
  const allSubstanceChecked =
    draftSubstanceChecklist.length > 0 && substanceCheckedCount === draftSubstanceChecklist.length;

  const showTempFeedback = (msg: string) => {
    setModalFeedback(msg);
    setTimeout(() => setModalFeedback(''), 3500);
  };

  const handleSaveDraft = () => {
    if (!inspectedApp) return;
    onSaveChecklistDraft(
      inspectedApp.id,
      draftChecklist,
      activeVerifier,
      generalNote,
      inspectedApp.status === 'Telaah & Mediasi Substansi' ? draftSubstanceChecklist : undefined
    );
    showTempFeedback(
      `Progres pemeriksaan disimpan sementara oleh ${activeVerifier.fullName} (NIP. ${activeVerifier.nip}).`
    );
  };

  const handleReturnRevision = () => {
    if (!inspectedApp || !hasAnyInvalid) return;
    onReturnForRevision(inspectedApp.id, activeVerifier, draftChecklist, generalNote);
    setGeneralNote('');
    showTempFeedback(
      `Berkas ${inspectedApp.registrationNumber} dikembalikan ke pemohon beserta catatan dokumen tidak sesuai.`
    );
  };

  const handleForwardMediator = () => {
    if (!inspectedApp || !allValid) return;
    onForwardToMediator(inspectedApp.id, activeVerifier, draftChecklist, generalNote);
    setGeneralNote('');
    showTempFeedback(
      `Berkas ${inspectedApp.registrationNumber} lolos verifikasi dan diteruskan ke tahap Telaah & Mediasi Substansi.`
    );
  };

  const handleSignerAuthorityChange = (type: SignerAuthorityType) => {
    setSignerAuthority(type);
    const profile = signerProfiles[type];
    setSignerPositionText(profile.positionLines.join('\n'));
    setSignerFullName(profile.fullName);
    setSignerRank(profile.rank);
    setSignerNip(profile.nip.replace(/^NIP\.?\s*/i, ''));
    setSignatureImageDataUrl(profile.signatureImageDataUrl);
    setSignatureImageScale(profile.signatureImageScale ?? 100);
  };

  const handleIssueFromModal = () => {
    if (!inspectedApp) return;
    const cleanedLines = signerPositionText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const signerPayload: CertificateSigner = {
      authorityType: signerAuthority,
      positionLines:
        cleanedLines.length > 0 ? cleanedLines : DEFAULT_CERTIFICATE_SIGNER.positionLines,
      fullName: signerFullName.trim() || DEFAULT_CERTIFICATE_SIGNER.fullName,
      rank: signerRank.trim(),
      nip: signerNip.trim().replace(/^NIP\.?\s*/i, '') || DEFAULT_CERTIFICATE_SIGNER.nip,
      signatureMethod,
      signatureImageDataUrl,
      signatureImageScale,
    };
    onIssueCertificate(
      inspectedApp.id,
      activeVerifier,
      generalNote,
      signerPayload,
      draftSubstanceChecklist
    );
    setGeneralNote('');
    showTempFeedback(
      `Tanda bukti resmi dan QR Code untuk ${inspectedApp.registrationNumber} berhasil diterbitkan (Penanda tangan: ${signerPayload.fullName}).`
    );
  };

  // Officer management handlers
  const openAddOfficerForm = () => {
    setEditingOfficer(null);
    setOfficerFullName('');
    setOfficerNip('');
    setOfficerPosition('Staf Verifikator Bidang HI');
    setOfficerStatus('Aktif');
    setOfficerFormError('');
    setOfficerFormOpen(true);
  };

  const openEditOfficerForm = (officer: VerifierOfficer) => {
    setEditingOfficer(officer);
    setOfficerFullName(officer.fullName);
    setOfficerNip(officer.nip);
    setOfficerPosition(officer.position);
    setOfficerStatus(officer.status);
    setOfficerFormError('');
    setOfficerFormOpen(true);
  };

  const handleSaveOfficer = (e: React.FormEvent) => {
    e.preventDefault();
    setOfficerFormError('');
    if (!officerFullName.trim() || !officerNip.trim() || !officerPosition.trim()) {
      setOfficerFormError('Nama lengkap, NIP, dan jabatan wajib diisi.');
      return;
    }
    if (editingOfficer) {
      if (
        editingOfficer.status === 'Aktif' &&
        officerStatus === 'Nonaktif' &&
        activeOfficersOnly.length <= 1
      ) {
        setOfficerFormError('Minimal harus ada 1 petugas verifikator yang berstatus Aktif.');
        return;
      }
      onUpdateVerifier(editingOfficer.id, {
        fullName: officerFullName.trim(),
        nip: officerNip.trim(),
        position: officerPosition.trim(),
        status: officerStatus,
      });
    } else {
      const created = onAddVerifier({
        fullName: officerFullName.trim(),
        nip: officerNip.trim(),
        position: officerPosition.trim(),
        status: officerStatus,
      });
      if (created.status === 'Aktif') {
        onSelectActiveVerifier(created.id);
      }
    }
    setOfficerFormOpen(false);
  };

  const handleToggleStatus = (officer: VerifierOfficer) => {
    if (officer.status === 'Aktif' && activeOfficersOnly.length <= 1) {
      return;
    }
    onToggleVerifierStatus(officer.id);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Active Verifier Profile Switcher */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold text-[#1E6091]">
            Bidang Hubungan Industrial · Disnakertrans Kabupaten Mesuji
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0F2942] sm:text-3xl">
            Dasbor Verifikator Administrasi &amp; Staf Bidang HI
          </h1>
        </div>

        {/* Active Officer Selector in top-right corner */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#1E6091] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">
                  Profil Petugas Bertugas
                </p>
                <select
                  aria-label="Pemilih Profil Petugas Verifikator Aktif"
                  value={activeVerifier?.id ?? ''}
                  onChange={(e) => onSelectActiveVerifier(e.target.value)}
                  className="max-w-[320px] truncate bg-transparent text-xs font-bold text-[#0F2942] focus:outline-none"
                >
                  {activeOfficersOnly.map((off) => (
                    <option key={off.id} value={off.id}>
                      {off.fullName} — NIP. {off.nip}
                    </option>
                  ))}
                </select>
                {activeVerifier && (
                  <p className="font-mono text-[11px] text-slate-500">
                    {activeVerifier.position} · NIP. {activeVerifier.nip}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs: Antrean Verifikator vs Antrean Mediator HI vs Data Petugas Verifikator */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('antrean');
              setStatusFilter('SEMUA');
            }}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'antrean'
                ? 'bg-[#0F2942] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#0F2942]'
            }`}
          >
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            <span>Antrean Verifikator Administrasi ({applications.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('mediator');
              setStatusFilter('SEMUA');
            }}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'mediator'
                ? 'bg-[#0F2942] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#0F2942]'
            }`}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Antrean Mediator HI ({countByStatus.telaah})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('petugas')}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'petugas'
                ? 'bg-[#0F2942] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#0F2942]'
            }`}
          >
            <UserCog className="h-4 w-4" aria-hidden="true" />
            <span>Data Petugas Verifikator ({verifiers.length})</span>
          </button>
        </div>

        {activeTab === 'petugas' && (
          <button
            type="button"
            onClick={openAddOfficerForm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E6091] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F2942] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Petugas Verifikator</span>
          </button>
        )}
      </div>

      {activeTab !== 'petugas' ? (
        <div className="space-y-6">
          {/* 5-Stage Queue Summary Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { label: 'Diterima', value: countByStatus.diterima, status: 'Diterima' as const },
              {
                label: 'Verifikasi Administrasi',
                value: countByStatus.verifikasi,
                status: 'Verifikasi Administrasi' as const,
              },
              {
                label: 'Perbaikan Berkas',
                value: countByStatus.perbaikan,
                status: 'Perbaikan Berkas' as const,
              },
              {
                label: 'Telaah & Mediasi',
                value: countByStatus.telaah,
                status: 'Telaah & Mediasi Substansi' as const,
              },
              {
                label: 'Selesai / Terbit',
                value: countByStatus.selesai,
                status: 'Selesai / Terbit' as const,
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() =>
                  setStatusFilter((prev) => (prev === item.status ? 'SEMUA' : item.status))
                }
                className={`rounded-xl border p-4 text-left transition-colors ${
                  statusFilter === item.status
                    ? 'border-[#0F2942] bg-[#0F2942] text-white'
                    : 'border-slate-200 bg-white text-[#0F2942] hover:border-[#1E6091]'
                }`}
              >
                <p
                  className={`text-xs font-medium ${
                    statusFilter === item.status ? 'text-slate-200' : 'text-slate-500'
                  }`}
                >
                  {item.label}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{item.value}</p>
              </button>
            ))}
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari registrasi / perusahaan..."
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-xs text-[#0F2942] focus:border-[#1E6091] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                aria-label="Filter Jenis Layanan"
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value as 'SEMUA' | ServiceCode)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
              >
                <option value="SEMUA">Semua Jenis Layanan (5 Modul)</option>
                {SERVICE_CATALOG.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.shortTitle}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter Status Berkas"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'SEMUA' | ApplicationStatus)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
              >
                <option value="SEMUA">Semua Status</option>
                <option value="Diterima">Diterima</option>
                <option value="Verifikasi Administrasi">Verifikasi Administrasi</option>
                <option value="Perbaikan Berkas">Perbaikan Berkas</option>
                <option value="Telaah & Mediasi Substansi">Telaah &amp; Mediasi Substansi</option>
                <option value="Selesai / Terbit">Selesai / Terbit</option>
              </select>
            </div>

            <span className="font-mono text-xs text-slate-500 tabular-nums">
              Menampilkan {filteredApps.length} dari {applications.length} berkas
            </span>
          </div>

          {/* Queue Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {filteredApps.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <FolderOpen className="mb-3 h-10 w-10 text-slate-400" aria-hidden="true" />
                {applications.length === 0 || (activeTab === 'mediator' && countByStatus.telaah === 0) ? (
                  <p className="max-w-md text-sm font-medium text-slate-600">
                    Belum ada data permohonan masuk. Silakan ajukan permohonan baru melalui menu Pengajuan Layanan.
                  </p>
                ) : (
                  <p className="text-sm font-medium text-slate-600">
                    Tidak ada berkas yang cocok dengan filter yang dipilih.
                  </p>
                )}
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
                      <th className="px-4 py-3.5 text-right">Pemeriksaan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredApps.map((app) => {
                      const checklist = buildDefaultChecklist(app);
                      const validCount = checklist.filter((c) => c.decision === 'Sesuai').length;
                      return (
                        <tr key={app.id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3.5 align-top">
                            <span className="font-mono text-xs font-semibold text-[#1E6091] tabular-nums whitespace-nowrap">
                              {app.registrationNumber}
                            </span>
                            <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                              Checklist: {validCount}/{checklist.length} Sesuai
                            </p>
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <p className="font-semibold text-[#0F2942]">{app.companyOrOrgName}</p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {app.applicantName} · {app.workerCount} Pekerja
                            </p>
                            {app.verifierName && (
                              <p className="mt-1 text-[11px] text-slate-500">
                                Petugas: {app.verifierName}
                                {app.verifierNip ? ` (${app.verifierNip})` : ''}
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
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openInspectModal(app)}
                                className="inline-flex items-center gap-1.5 rounded-md bg-[#0F2942] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E6091] whitespace-nowrap shrink-0"
                              >
                                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Periksa Berkas</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Tab 2: Manajemen Data Akun & Profil Verifikator HI */
        <div className="space-y-6">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#1E6091]" aria-hidden="true" />
                <h2 className="font-display text-sm font-bold text-[#0F2942]">
                  Daftar Akun Petugas Verifikator Administrasi &amp; Bidang HI
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {activeOfficersOnly.length} Aktif · {verifiers.length} Total
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-white text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-5 py-3.5">Nama Lengkap</th>
                    <th className="px-5 py-3.5">NIP</th>
                    <th className="px-5 py-3.5">Jabatan</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Pengaturan Akun</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {verifiers.map((officer) => {
                    const isCurrentDuty = activeVerifier?.id === officer.id;
                    const isLastActive =
                      officer.status === 'Aktif' && activeOfficersOnly.length <= 1;

                    return (
                      <tr key={officer.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#0F2942]">
                              {officer.fullName}
                            </span>
                            {isCurrentDuty && (
                              <span className="rounded border border-[#1E6091]/30 bg-[#1E6091]/10 px-2 py-0.5 text-[11px] font-semibold text-[#1E6091]">
                                Sedang Bertugas
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          {officer.nip}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-700">{officer.position}</td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                              officer.status === 'Aktif'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-slate-300 bg-slate-100 text-slate-600'
                            }`}
                          >
                            {officer.status === 'Aktif' ? (
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{officer.status}</span>
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex justify-end gap-2">
                            {officer.status === 'Aktif' && !isCurrentDuty && (
                              <button
                                type="button"
                                onClick={() => onSelectActiveVerifier(officer.id)}
                                className="rounded-md border border-[#1E6091]/30 bg-[#1E6091]/5 px-2.5 py-1.5 text-xs font-semibold text-[#1E6091] hover:bg-[#1E6091]/10 whitespace-nowrap shrink-0"
                              >
                                Jadikan Petugas Aktif
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditOfficerForm(officer)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 whitespace-nowrap shrink-0"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={isLastActive}
                              onClick={() => handleToggleStatus(officer)}
                              title={
                                isLastActive
                                  ? 'Minimal 1 petugas harus tetap aktif'
                                  : undefined
                              }
                              className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                                officer.status === 'Aktif'
                                  ? 'border-amber-300 bg-amber-50 text-[#B45309] hover:bg-amber-100'
                                  : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              }`}
                            >
                              {officer.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pemeriksaan Berkas & Checklist Syarat Dokumen */}
      {inspectedApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/60 p-3 sm:p-5 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-inspect-title"
        >
          <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            {/* Modal Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-bold text-[#1E6091]">
                    {inspectedApp.registrationNumber}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{getServiceInfo(inspectedApp.serviceCode).title}</span>
                </div>
                <h2
                  id="modal-inspect-title"
                  className="mt-0.5 font-display text-lg font-bold text-[#0F2942]"
                >
                  {inspectedApp.companyOrOrgName}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <StatusBadge status={inspectedApp.status} />
                <button
                  type="button"
                  onClick={closeInspectModal}
                  aria-label="Tutup modal pemeriksaan berkas"
                  className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200 hover:text-[#0F2942]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="overflow-y-auto p-5 sm:p-6 space-y-6">
              {modalFeedback && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>{modalFeedback}</span>
                </div>
              )}

              {/* Active Duty Officer Banner & Applicant Summary */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-4 text-xs">
                <div>
                  <span className="text-slate-500">Pemohon / Jabatan</span>
                  <p className="mt-0.5 font-semibold text-[#0F2942]">{inspectedApp.applicantName}</p>
                  <p className="text-slate-600">{inspectedApp.applicantRole}</p>
                </div>
                <div>
                  <span className="text-slate-500">Kecamatan &amp; Sektor</span>
                  <p className="mt-0.5 font-semibold text-[#0F2942]">
                    Kec. {inspectedApp.kecamatan}
                  </p>
                  <p className="text-slate-600">{inspectedApp.sector}</p>
                </div>
                <div>
                  <span className="text-slate-500">Kontak &amp; Pekerja</span>
                  <p className="mt-0.5 font-mono text-[#0F2942]">{inspectedApp.phone}</p>
                  <p className="font-mono text-slate-600 tabular-nums">
                    {inspectedApp.workerCount} Pekerja
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Petugas Pemeriksa Aktif</span>
                  <p className="mt-0.5 font-semibold text-[#0F2942]">
                    {activeVerifier?.fullName}
                  </p>
                  <p className="font-mono text-[11px] text-[#1E6091]">
                    NIP. {activeVerifier?.nip}
                  </p>
                </div>
              </div>

              {/* Uploaded PDF Files */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[#0F2942]">
                    Berkas PDF Terunggah Pemohon ({inspectedApp.documents.length} File)
                  </h3>
                  {inspectedApp.serviceCode === 'PKWT' && onViewPkwtAgreement && (
                    <button
                      type="button"
                      onClick={() => onViewPkwtAgreement(inspectedApp)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#1E6091] bg-[#1E6091]/5 px-3 py-1.5 text-xs font-semibold text-[#1E6091] transition-colors hover:bg-[#1E6091]/10 whitespace-nowrap shrink-0"
                    >
                      <FileSignature className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pratinjau / Cetak Perjanjian PKWT</span>
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {inspectedApp.documents.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() =>
                        setPreviewDocName((prev) => (prev === doc.name ? null : doc.name))
                      }
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                        previewDocName === doc.name
                          ? 'border-[#1E6091] bg-[#1E6091]/10 text-[#0F2942]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-[#1E6091]'
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5 text-[#1E6091] shrink-0" aria-hidden="true" />
                      <span className="font-mono font-medium">{doc.name}</span>
                      <span className="text-slate-400">({doc.sizeLabel})</span>
                      <Eye className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    </button>
                  ))}
                </div>

                {previewDocName && (
                  <div className="rounded-lg border border-[#1E6091]/30 bg-[#1E6091]/5 p-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-[#0F2942]">
                        Pratinjau Dokumen PDF: {previewDocName}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewDocName(null)}
                        className="font-semibold text-[#1E6091] hover:underline"
                      >
                        Tutup Pratinjau
                      </button>
                    </div>
                    <p className="mt-1.5 text-slate-600">
                      Berkas PDF milik <strong>{inspectedApp.companyOrOrgName}</strong> (Kec.{' '}
                      {inspectedApp.kecamatan}) siap diperiksa kesesuaiannya terhadap{' '}
                      {getServiceInfo(inspectedApp.serviceCode).legalBasis}.
                    </p>
                  </div>
                )}
              </div>

              {/* Checklist Syarat Dokumen Otomatis per Jenis Layanan */}
              <div className="space-y-3 border-t border-slate-200 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0F2942]">
                      Checklist Syarat Dokumen — {getServiceInfo(inspectedApp.serviceCode).shortTitle}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Periksa setiap dokumen persyaratan dan tetapkan status Sesuai atau Tidak Sesuai beserta catatannya.
                    </p>
                  </div>
                  <div className="font-mono text-xs text-slate-600 tabular-nums">
                    <span className="font-semibold text-emerald-700">{sesuaiCount} Sesuai</span> ·{' '}
                    <span className="font-semibold text-[#B45309]">
                      {tidakSesuaiCount} Tidak Sesuai
                    </span>{' '}
                    · {draftChecklist.length} Total
                  </div>
                </div>

                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
                  {draftChecklist.map((item, idx) => {
                    const isDisabled = inspectedApp.status === 'Selesai / Terbit';
                    return (
                      <div
                        key={item.requirementLabel}
                        className={`p-4 transition-colors ${
                          item.decision === 'Tidak Sesuai'
                            ? 'bg-amber-50/40'
                            : item.decision === 'Sesuai'
                              ? 'bg-emerald-50/25'
                              : 'bg-white'
                        }`}
                      >
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#0F2942]">
                              <span className="mr-2 font-mono text-slate-400 tabular-nums">
                                0{idx + 1}.
                              </span>
                              {item.requirementLabel}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={isDisabled}
                              onClick={() => updateChecklistDecision(idx, 'Sesuai')}
                              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                                item.decision === 'Sesuai'
                                  ? 'border-emerald-700 bg-emerald-700 text-white'
                                  : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-600 hover:text-emerald-700'
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Sesuai</span>
                            </button>

                            <button
                              type="button"
                              disabled={isDisabled}
                              onClick={() => updateChecklistDecision(idx, 'Tidak Sesuai')}
                              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                                item.decision === 'Tidak Sesuai'
                                  ? 'border-[#D97706] bg-[#D97706] text-white'
                                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#D97706] hover:text-[#B45309]'
                              }`}
                            >
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Tidak Sesuai</span>
                            </button>
                          </div>
                        </div>

                        <div className="mt-2.5">
                          <input
                            type="text"
                            disabled={isDisabled}
                            value={item.note}
                            onChange={(e) => updateChecklistNote(idx, e.target.value)}
                            placeholder={`Catatan pemeriksaan untuk "${item.requirementLabel}"...`}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#0F2942] placeholder:text-slate-400 focus:border-[#1E6091] focus:outline-none disabled:bg-slate-100"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Indikator Telaah Substansi Mediator HI — Kepatuhan UU No. 27 Tahun 2026 */}
              {(inspectedApp.status === 'Telaah & Mediasi Substansi' ||
                inspectedApp.status === 'Selesai / Terbit') && (
                <div className="space-y-3 border-t border-slate-200 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#1E6091]"
                        aria-hidden="true"
                      />
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#0F2942]">
                          Indikator Telaah Substansi Mediator HI — Kepatuhan UU No. 27 Tahun 2026
                        </h3>
                        <p className="text-xs text-slate-500">
                          Verifikasi substansi khusus perlindungan tenaga kerja sesuai Undang-Undang Nomor 27 Tahun 2026 sebelum penerbitan surat tanda bukti.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          allSubstanceChecked ? 'text-emerald-700' : 'text-[#B45309]'
                        }`}
                      >
                        {substanceCheckedCount}/{draftSubstanceChecklist.length} Terverifikasi
                      </span>
                      {inspectedApp.status === 'Telaah & Mediasi Substansi' &&
                        !allSubstanceChecked && (
                          <button
                            type="button"
                            onClick={checkAllSubstanceItems}
                            className="rounded-md border border-[#1E6091]/30 bg-[#1E6091]/5 px-2.5 py-1 text-[11px] font-semibold text-[#1E6091] hover:bg-[#1E6091]/10"
                          >
                            Centang Semua
                          </button>
                        )}
                    </div>
                  </div>

                  <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                    {draftSubstanceChecklist.map((item) => {
                      const isReadOnly = inspectedApp.status === 'Selesai / Terbit';
                      return (
                        <label
                          key={item.id}
                          className={`flex items-start gap-3 p-3.5 text-xs transition-colors ${
                            isReadOnly ? 'cursor-default' : 'cursor-pointer hover:bg-slate-50'
                          } ${item.checked ? 'bg-emerald-50/30' : ''}`}
                        >
                          <input
                            type="checkbox"
                            disabled={isReadOnly}
                            checked={item.checked}
                            onChange={() => toggleSubstanceItem(item.id)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F2942] focus:ring-[#1E6091] disabled:opacity-70"
                          />
                          <span
                            className={`leading-relaxed ${
                              item.checked ? 'font-medium text-[#0F2942]' : 'text-slate-700'
                            }`}
                          >
                            {item.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action Bar & Decisions */}
              {inspectedApp.status === 'Selesai / Terbit' ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="text-xs text-emerald-900">
                    <p className="font-bold">Berkas Telah Selesai &amp; Diterbitkan</p>
                    <p className="mt-0.5 font-mono">
                      Nomor Surat: {inspectedApp.certificateNumber ?? '-'} · Terbit{' '}
                      {formatWaktuIndonesia(inspectedApp.issuedAt ?? inspectedApp.updatedAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {inspectedApp.serviceCode === 'PKWT' && onViewPkwtAgreement && (
                      <button
                        type="button"
                        onClick={() => onViewPkwtAgreement(inspectedApp)}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#1E6091] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E6091] hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        <FileSignature className="h-4 w-4" aria-hidden="true" />
                        <span>Naskah Perjanjian PKWT</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onViewCertificate(inspectedApp)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E6091] whitespace-nowrap shrink-0"
                    >
                      <QrCode className="h-4 w-4" aria-hidden="true" />
                      <span>Lihat &amp; Cetak Tanda Bukti Elektronik</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div>
                    <label
                      htmlFor="general-verifier-note"
                      className="block text-xs font-bold text-[#0F2942]"
                    >
                      Ringkasan Catatan Verifikator (Opsional)
                    </label>
                    <textarea
                      id="general-verifier-note"
                      rows={2}
                      value={generalNote}
                      onChange={(e) => setGeneralNote(e.target.value)}
                      placeholder="Tambahkan arahan umum untuk pemohon atau catatan pengantar untuk Mediator HI..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                    />
                  </div>

                  {inspectedApp.status === 'Telaah & Mediasi Substansi' && (
                    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                        <div>
                          <p className="text-xs font-bold text-[#0F2942]">
                            Data Pejabat Penanda Tangan Surat (Permendagri No. 1 Tahun 2023)
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Sesuaikan opsi penanda tangan, nama, jabatan, pangkat/golongan, dan NIP sebelum menerbitkan surat.
                          </p>
                        </div>
                        <div className="flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
                          <button
                            type="button"
                            onClick={() => handleSignerAuthorityChange('an_kepala_dinas')}
                            className={`rounded px-2.5 py-1 transition-colors ${
                              signerAuthority === 'an_kepala_dinas'
                                ? 'bg-[#0F2942] text-white'
                                : 'text-slate-600 hover:text-[#0F2942]'
                            }`}
                          >
                            a.n. Kepala Dinas (Kabid HI)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSignerAuthorityChange('kepala_dinas')}
                            className={`rounded px-2.5 py-1 transition-colors ${
                              signerAuthority === 'kepala_dinas'
                                ? 'bg-[#0F2942] text-white'
                                : 'text-slate-600 hover:text-[#0F2942]'
                            }`}
                          >
                            Langsung Kepala Dinas
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-700">
                            Susunan Jabatan (diakhiri tanda koma)
                          </label>
                          <textarea
                            rows={signerAuthority === 'an_kepala_dinas' ? 3 : 2}
                            value={signerPositionText}
                            onChange={(e) => setSignerPositionText(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700">
                            Nama Lengkap &amp; Gelar Pejabat
                          </label>
                          <input
                            type="text"
                            value={signerFullName}
                            onChange={(e) => setSignerFullName(e.target.value)}
                            placeholder="MULYADI, S.Kep"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700">
                              Pangkat / Golongan
                            </label>
                            <input
                              type="text"
                              value={signerRank}
                              onChange={(e) => setSignerRank(e.target.value)}
                              placeholder="Pembina (III/d)"
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700">
                              Nomor NIP
                            </label>
                            <input
                              type="text"
                              value={signerNip}
                              onChange={(e) => setSignerNip(e.target.value)}
                              placeholder="19820910 200501 1 007"
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      <SignatureSettingsControl
                        signatureMethod={signatureMethod}
                        onChangeMethod={setSignatureMethod}
                        imageDataUrl={signatureImageDataUrl}
                        onChangeImage={setSignatureImageDataUrl}
                        imageScale={signatureImageScale}
                        onChangeScale={setSignatureImageScale}
                        hasSavedProfileSpecimen={Boolean(
                          signerProfiles[signerAuthority]?.signatureImageDataUrl
                        )}
                        onRestoreProfileSpecimen={() => {
                          const profile = signerProfiles[signerAuthority];
                          setSignatureImageDataUrl(profile?.signatureImageDataUrl);
                          setSignatureImageScale(profile?.signatureImageScale ?? 100);
                        }}
                        signerFullName={signerFullName || signerProfiles[signerAuthority].fullName}
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[11px] text-slate-600">
                      {!hasAnyInvalid && !allValid
                        ? `Lengkapi checklist (${sesuaiCount}/${draftChecklist.length} Sesuai) untuk meneruskan ke Mediator HI atau tandai Tidak Sesuai jika ada kekurangan.`
                        : hasAnyInvalid
                          ? `Terdapat ${tidakSesuaiCount} dokumen Tidak Sesuai. Gunakan tombol Kembalikan ke Pemohon.`
                          : 'Seluruh dokumen persyaratan Sesuai. Berkas siap diteruskan ke Mediator HI.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveDraft}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        <Save className="h-3.5 w-3.5 text-[#1E6091]" aria-hidden="true" />
                        <span>Simpan Sementara</span>
                      </button>

                      <button
                        type="button"
                        disabled={!hasAnyInvalid}
                        onClick={handleReturnRevision}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D97706] bg-[#D97706] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B45309] disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-200 disabled:text-slate-400 whitespace-nowrap shrink-0"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Kembalikan ke Pemohon (Perbaikan Berkas)</span>
                      </button>

                      {inspectedApp.status !== 'Telaah & Mediasi Substansi' ? (
                        <button
                          type="button"
                          disabled={!allValid}
                          onClick={handleForwardMediator}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E6091] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 whitespace-nowrap shrink-0"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Lolos Verifikasi &amp; Teruskan ke Mediator HI</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleIssueFromModal}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
                        >
                          <FileCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Terbitkan Tanda Bukti &amp; QR Code</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Log Riwayat Petugas (Bottom of Detail Modal) */}
              <div className="border-t border-slate-200 pt-5">
                <div className="mb-3 flex items-center gap-2">
                  <History className="h-4 w-4 text-[#1E6091]" aria-hidden="true" />
                  <h3 className="font-display text-sm font-bold text-[#0F2942]">
                    Log Riwayat Pemeriksaan &amp; Petugas
                  </h3>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">Tanggal &amp; Jam</th>
                        <th className="px-3.5 py-2.5 font-semibold">Petugas Verifikator</th>
                        <th className="px-3.5 py-2.5 font-semibold">NIP</th>
                        <th className="px-3.5 py-2.5 font-semibold">Ringkasan Tindakan</th>
                        <th className="px-3.5 py-2.5 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {[...inspectedApp.timeline].reverse().map((log) => (
                        <tr key={log.id} className="align-top">
                          <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap tabular-nums">
                            {formatWaktuIndonesia(log.timestamp)}
                          </td>
                          <td className="px-3.5 py-2.5 font-semibold text-[#0F2942]">
                            {log.actor}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap tabular-nums">
                            {log.actorNip ? log.actorNip : '—'}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-700">
                            <p className="font-semibold text-[#0F2942]">{log.title}</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                              {log.note}
                            </p>
                          </td>
                          <td className="px-3.5 py-2.5">
                            <StatusBadge status={log.status} compact />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Petugas Verifikator */}
      {officerFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveOfficer}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-base font-bold text-[#0F2942]">
                {editingOfficer
                  ? 'Edit Akun Petugas Verifikator'
                  : 'Tambah Petugas Verifikator Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setOfficerFormOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {officerFormError && (
              <p className="mt-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                {officerFormError}
              </p>
            )}

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Lengkap &amp; Gelar
                </label>
                <input
                  type="text"
                  required
                  value={officerFullName}
                  onChange={(e) => setOfficerFullName(e.target.value)}
                  placeholder="Contoh: Satria Agus Prayoga, S.Sos"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  NIP (Nomor Induk Pegawai)
                </label>
                <input
                  type="text"
                  required
                  value={officerNip}
                  onChange={(e) => setOfficerNip(e.target.value)}
                  placeholder="Contoh: 19890831 201403 1 003"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Jabatan
                </label>
                <input
                  type="text"
                  required
                  value={officerPosition}
                  onChange={(e) => setOfficerPosition(e.target.value)}
                  placeholder="Contoh: Verifikator Administrasi Bidang HI"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Status Akun
                </label>
                <select
                  value={officerStatus}
                  onChange={(e) => setOfficerStatus(e.target.value as 'Aktif' | 'Nonaktif')}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F2942] focus:border-[#1E6091] focus:outline-none"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOfficerFormOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E6091]"
              >
                {editingOfficer ? 'Simpan Perubahan' : 'Simpan Petugas'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
