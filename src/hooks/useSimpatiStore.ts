import { useEffect, useState } from 'react';
import {
  DEMO_APPLICATIONS,
  DEMO_IKM_SURVEYS,
  INITIAL_APPLICATIONS,
  INITIAL_IKM_SURVEYS,
  INITIAL_VERIFIERS,
  SERVICE_CATALOG,
  UU_27_2026_SUBSTANCE_INDICATORS,
} from '../data/simpatiData';
import {
  ApplicationStatus,
  CertificateSigner,
  DocumentChecklistItem,
  IkmSurveyEntry,
  KecamatanMesuji,
  PkwtAgreementDetails,
  ServiceApplication,
  ServiceCode,
  SignerAuthorityType,
  SignerSpecimenProfile,
  SubstanceChecklistItem,
  UploadedDocument,
  VerifierOfficer,
} from '../types/simpati';

export const INITIAL_SIGNER_PROFILES: Record<SignerAuthorityType, SignerSpecimenProfile> = {
  an_kepala_dinas: {
    id: 'an_kepala_dinas',
    label: 'MULYADI, S.Kep — Kepala Bidang Hubungan Industrial',
    authorityType: 'an_kepala_dinas',
    positionLines: [
      'a.n. KEPALA DINAS TENAGA KERJA DAN TRANSMIGRASI',
      'KABUPATEN MESUJI',
      'KEPALA BIDANG HUBUNGAN INDUSTRIAL,',
    ],
    fullName: 'MULYADI, S.Kep',
    rank: 'Pembina (III/d)',
    nip: '19820910 200501 1 007',
    signatureImageScale: 100,
  },
  kepala_dinas: {
    id: 'kepala_dinas',
    label: 'Kepala Dinas Tenaga Kerja dan Transmigrasi Kabupaten Mesuji',
    authorityType: 'kepala_dinas',
    positionLines: [
      'KEPALA DINAS TENAGA KERJA DAN TRANSMIGRASI',
      'KABUPATEN MESUJI,',
    ],
    fullName: 'NAJMUL FIKRI, S.Sos., M.M.',
    rank: 'Pembina Utama Muda (IV/c)',
    nip: '19720514 199803 1 005',
    signatureImageScale: 100,
  },
};

export const DEFAULT_CERTIFICATE_SIGNER: CertificateSigner = {
  authorityType: 'an_kepala_dinas',
  positionLines: INITIAL_SIGNER_PROFILES.an_kepala_dinas.positionLines,
  fullName: INITIAL_SIGNER_PROFILES.an_kepala_dinas.fullName,
  rank: INITIAL_SIGNER_PROFILES.an_kepala_dinas.rank,
  nip: INITIAL_SIGNER_PROFILES.an_kepala_dinas.nip,
  signatureMethod: 'qr_only',
  signatureImageScale: 100,
};

const STORAGE_APPS_KEY = 'simpati_hi_mesuji_apps_v3';
const STORAGE_IKM_KEY = 'simpati_hi_mesuji_ikm_v3';
const STORAGE_VERIFIERS_KEY = 'simpati_hi_mesuji_verifiers_v3';
const STORAGE_ACTIVE_VERIFIER_KEY = 'simpati_hi_mesuji_active_verifier_v3';
const STORAGE_SPECIMEN_PROFILES_KEY = 'simpati_hi_mesuji_specimen_profiles_v2';

export interface CreateApplicationPayload {
  serviceCode: ServiceCode;
  applicantType: 'Perusahaan' | 'Serikat Pekerja' | 'Pekerja';
  companyOrOrgName: string;
  applicantName: string;
  applicantRole: string;
  phone: string;
  email: string;
  kecamatan: KecamatanMesuji;
  address: string;
  sector: string;
  workerCount: number;
  summaryNote: string;
  pkwtAgreement?: PkwtAgreementDetails;
  files: { name: string; requirementLabel: string; sizeLabel: string }[];
}

export function buildDefaultChecklist(app: ServiceApplication): DocumentChecklistItem[] {
  const catalog = SERVICE_CATALOG.find((s) => s.code === app.serviceCode);
  const requiredDocs = catalog?.requiredDocuments ?? [];

  if (app.documentChecklist && app.documentChecklist.length === requiredDocs.length) {
    return app.documentChecklist;
  }

  return requiredDocs.map((reqLabel, idx) => {
    if (app.status === 'Selesai / Terbit' || app.status === 'Telaah & Mediasi Substansi') {
      return {
        requirementLabel: reqLabel,
        decision: 'Sesuai',
        note: 'Dokumen lengkap dan memenuhi ketentuan.',
      };
    }
    if (app.status === 'Perbaikan Berkas' && idx === requiredDocs.length - 1) {
      return {
        requirementLabel: reqLabel,
        decision: 'Tidak Sesuai',
        note: app.revisionNote ?? 'Dokumen perlu diperbaiki / diunggah ulang.',
      };
    }
    if (app.status === 'Perbaikan Berkas') {
      return {
        requirementLabel: reqLabel,
        decision: 'Sesuai',
        note: 'Terverifikasi lengkap.',
      };
    }
    return {
      requirementLabel: reqLabel,
      decision: 'Belum Diperiksa',
      note: '',
    };
  });
}

export function buildDefaultSubstanceChecklist(
  app: ServiceApplication
): SubstanceChecklistItem[] {
  if (
    app.substanceChecklist &&
    app.substanceChecklist.length === UU_27_2026_SUBSTANCE_INDICATORS.length
  ) {
    return app.substanceChecklist;
  }
  return UU_27_2026_SUBSTANCE_INDICATORS.map((indicator) => ({
    id: indicator.id,
    label: indicator.label,
    checked: app.status === 'Selesai / Terbit',
  }));
}

export function useSimpatiStore() {
  const [applications, setApplications] = useState<ServiceApplication[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_APPS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback to clean initial state
    }
    return INITIAL_APPLICATIONS;
  });

  const [ikmSurveys, setIkmSurveys] = useState<IkmSurveyEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_IKM_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback to clean initial state
    }
    return INITIAL_IKM_SURVEYS;
  });

  const [verifiers, setVerifiers] = useState<VerifierOfficer[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_VERIFIERS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to initial officers
    }
    return INITIAL_VERIFIERS;
  });

  const [activeVerifierId, setActiveVerifierId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACTIVE_VERIFIER_KEY);
      if (saved && verifiers.some((v) => v.id === saved)) return saved;
    } catch {
      // Ignore
    }
    return INITIAL_VERIFIERS[0].id;
  });

  const [signerProfiles, setSignerProfiles] = useState<
    Record<SignerAuthorityType, SignerSpecimenProfile>
  >(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SPECIMEN_PROFILES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.an_kepala_dinas && parsed.kepala_dinas) {
          return {
            an_kepala_dinas: {
              ...INITIAL_SIGNER_PROFILES.an_kepala_dinas,
              ...parsed.an_kepala_dinas,
            },
            kepala_dinas: {
              ...INITIAL_SIGNER_PROFILES.kepala_dinas,
              ...parsed.kepala_dinas,
            },
          };
        }
      }
    } catch {
      // Fallback to initial profiles
    }
    return INITIAL_SIGNER_PROFILES;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_APPS_KEY, JSON.stringify(applications));
    } catch {
      // Ignore storage quota errors
    }
  }, [applications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_IKM_KEY, JSON.stringify(ikmSurveys));
    } catch {
      // Ignore storage quota errors
    }
  }, [ikmSurveys]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VERIFIERS_KEY, JSON.stringify(verifiers));
    } catch {
      // Ignore storage quota errors
    }
  }, [verifiers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_VERIFIER_KEY, activeVerifierId);
    } catch {
      // Ignore storage quota errors
    }
  }, [activeVerifierId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SPECIMEN_PROFILES_KEY, JSON.stringify(signerProfiles));
    } catch {
      // Ignore storage quota errors
    }
  }, [signerProfiles]);

  const activeVerifier =
    verifiers.find((v) => v.id === activeVerifierId && v.status === 'Aktif') ??
    verifiers.find((v) => v.status === 'Aktif') ??
    verifiers[0];

  const generateRegistrationNumber = (serviceCode: ServiceCode, currentList: ServiceApplication[]) => {
    const codePrefix = serviceCode === 'MEDIASI' ? 'MED' : serviceCode;
    const year = new Date().getFullYear();
    const nextNum = String(currentList.length + 1).padStart(3, '0');
    return `REG-${codePrefix}-${year}-${nextNum}`;
  };

  const generateCertificateNumber = (currentList: ServiceApplication[]) => {
    const issuedCount = currentList.filter((a) => Boolean(a.certificateNumber)).length + 23;
    const seq = String(issuedCount).padStart(3, '0');
    return `560/${seq}/IV.09/MSJ/${new Date().getFullYear()}`;
  };

  const createApplication = (payload: CreateApplicationPayload): ServiceApplication => {
    const now = new Date().toISOString();
    const regNumber = generateRegistrationNumber(payload.serviceCode, applications);
    const docs: UploadedDocument[] = payload.files.map((f, idx) => ({
      id: `doc-${Date.now()}-${idx}`,
      name: f.name,
      requirementLabel: f.requirementLabel,
      sizeLabel: f.sizeLabel,
      uploadedAt: now,
      verified: false,
    }));

    const catalog = SERVICE_CATALOG.find((s) => s.code === payload.serviceCode);
    const initialChecklist: DocumentChecklistItem[] = (catalog?.requiredDocuments ?? []).map(
      (reqLabel) => ({
        requirementLabel: reqLabel,
        decision: 'Belum Diperiksa',
        note: '',
      })
    );

    const newApp: ServiceApplication = {
      id: `app-${Date.now()}`,
      registrationNumber: regNumber,
      serviceCode: payload.serviceCode,
      applicantType: payload.applicantType,
      companyOrOrgName: payload.companyOrOrgName,
      applicantName: payload.applicantName,
      applicantRole: payload.applicantRole,
      phone: payload.phone,
      email: payload.email,
      kecamatan: payload.kecamatan,
      address: payload.address,
      sector: payload.sector,
      workerCount: payload.workerCount,
      summaryNote: payload.summaryNote,
      status: 'Diterima',
      submittedAt: now,
      updatedAt: now,
      documents: docs,
      documentChecklist: initialChecklist,
      ...(payload.pkwtAgreement ? { pkwtAgreement: payload.pkwtAgreement } : {}),
      onTimeSla: true,
      timeline: [
        {
          id: `tl-${Date.now()}`,
          status: 'Diterima',
          title: 'Permohonan Diterima Sistem',
          note: `Berkas pengajuan dengan nomor ${regNumber} berhasil diterima dan masuk antrean Verifikator Bidang HI.`,
          actor: 'Sistem SIMPATI-HI',
          timestamp: now,
        },
      ],
    };

    setApplications((prev) => [newApp, ...prev]);
    return newApp;
  };

  const resubmitRevision = (
    appId: string,
    replacementFileName: string,
    applicantNote: string
  ) => {
    const now = new Date().toISOString();
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id !== appId) return app;
        const newDoc: UploadedDocument = {
          id: `doc-rev-${Date.now()}`,
          name: replacementFileName,
          requirementLabel: 'Dokumen Perbaikan / Lampiran Revisi',
          sizeLabel: '840 KB',
          uploadedAt: now,
          verified: false,
        };
        const resetInvalidChecklist = buildDefaultChecklist(app).map((item) =>
          item.decision === 'Tidak Sesuai'
            ? { ...item, decision: 'Belum Diperiksa' as const }
            : item
        );
        return {
          ...app,
          status: 'Verifikasi Administrasi',
          updatedAt: now,
          revisionNote: undefined,
          documents: [...app.documents, newDoc],
          documentChecklist: resetInvalidChecklist,
          timeline: [
            ...app.timeline,
            {
              id: `tl-${Date.now()}`,
              status: 'Verifikasi Administrasi',
              title: 'Dokumen Perbaikan Diunggah Pemohon',
              note:
                applicantNote ||
                `Pemohon mengunggah dokumen perbaikan (${replacementFileName}) untuk verifikasi ulang.`,
              actor: `${app.applicantName} (Pemohon)`,
              timestamp: now,
            },
          ],
        };
      })
    );
  };

  const saveChecklistDraft = (
    appId: string,
    checklist: DocumentChecklistItem[],
    officer: VerifierOfficer,
    generalNote?: string,
    substanceChecklist?: SubstanceChecklistItem[]
  ) => {
    const now = new Date().toISOString();
    const sesuaiCount = checklist.filter((c) => c.decision === 'Sesuai').length;
    const tidakSesuaiCount = checklist.filter((c) => c.decision === 'Tidak Sesuai').length;
    const substanceCheckedCount = substanceChecklist
      ? substanceChecklist.filter((item) => item.checked).length
      : 0;
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id !== appId) return app;
        const nextStatus: ApplicationStatus =
          app.status === 'Diterima' ? 'Verifikasi Administrasi' : app.status;
        const defaultNote =
          app.status === 'Telaah & Mediasi Substansi' && substanceChecklist
            ? `Progres telaah substansi UU No. 27 Tahun 2026 disimpan: ${substanceCheckedCount}/${substanceChecklist.length} indikator kepatuhan terverifikasi.`
            : `Progres pemeriksaan disimpan: ${sesuaiCount} Sesuai, ${tidakSesuaiCount} Tidak Sesuai dari ${checklist.length} syarat dokumen.`;
        return {
          ...app,
          status: nextStatus,
          updatedAt: now,
          verifierName: officer.fullName,
          verifierNip: officer.nip,
          documentChecklist: checklist,
          ...(substanceChecklist ? { substanceChecklist } : {}),
          timeline: [
            ...app.timeline,
            {
              id: `tl-${Date.now()}`,
              status: nextStatus,
              title:
                app.status === 'Telaah & Mediasi Substansi'
                  ? 'Simpan Sementara Progres Telaah Substansi'
                  : 'Simpan Sementara Progres Checklist Verifikasi',
              note: generalNote?.trim() || defaultNote,
              actor: `${officer.fullName} (${officer.position})`,
              actorNip: officer.nip,
              timestamp: now,
            },
          ],
        };
      })
    );
  };

  const returnForRevision = (
    appId: string,
    officer: VerifierOfficer,
    checklist: DocumentChecklistItem[],
    generalNote?: string
  ) => {
    const now = new Date().toISOString();
    const invalidDocs = checklist.filter((c) => c.decision === 'Tidak Sesuai');
    const summaryParts = invalidDocs.map((item) =>
      item.note.trim()
        ? `${item.requirementLabel}: ${item.note.trim()}`
        : `${item.requirementLabel}: Dokumen belum sesuai persyaratan.`
    );
    if (generalNote?.trim()) {
      summaryParts.push(`Catatan tambahan: ${generalNote.trim()}`);
    }
    const combinedRevisionNote = summaryParts.join(' | ');

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id !== appId) return app;
        return {
          ...app,
          status: 'Perbaikan Berkas',
          updatedAt: now,
          verifierName: officer.fullName,
          verifierNip: officer.nip,
          documentChecklist: checklist,
          revisionNote: combinedRevisionNote,
          timeline: [
            ...app.timeline,
            {
              id: `tl-${Date.now()}`,
              status: 'Perbaikan Berkas',
              title: 'Dikembalikan ke Pemohon (Perbaikan Berkas)',
              note: combinedRevisionNote,
              actor: `${officer.fullName} (${officer.position})`,
              actorNip: officer.nip,
              timestamp: now,
            },
          ],
        };
      })
    );
  };

  const forwardToMediator = (
    appId: string,
    officer: VerifierOfficer,
    checklist: DocumentChecklistItem[],
    generalNote?: string
  ) => {
    const now = new Date().toISOString();
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id !== appId) return app;
        return {
          ...app,
          status: 'Telaah & Mediasi Substansi',
          updatedAt: now,
          verifierName: officer.fullName,
          verifierNip: officer.nip,
          revisionNote: undefined,
          documentChecklist: checklist,
          documents: app.documents.map((d) => ({ ...d, verified: true })),
          timeline: [
            ...app.timeline,
            {
              id: `tl-${Date.now()}`,
              status: 'Telaah & Mediasi Substansi',
              title: 'Lolos Verifikasi & Diteruskan ke Mediator HI',
              note:
                generalNote?.trim() ||
                `Seluruh ${checklist.length} dokumen persyaratan dinyatakan Sesuai. Berkas diteruskan ke tahap Telaah & Mediasi Substansi.`,
              actor: `${officer.fullName} (${officer.position})`,
              actorNip: officer.nip,
              timestamp: now,
            },
          ],
        };
      })
    );
  };

  const issueCertificate = (
    appId: string,
    officer: VerifierOfficer,
    note: string,
    signer?: CertificateSigner,
    substanceChecklist?: SubstanceChecklistItem[]
  ) => {
    const now = new Date().toISOString();
    const resolvedSigner = signer ?? DEFAULT_CERTIFICATE_SIGNER;
    const substanceSummary = substanceChecklist
      ? ` Telaah substansi kepatuhan UU No. 27 Tahun 2026: ${
          substanceChecklist.filter((i) => i.checked).length
        }/${substanceChecklist.length} indikator terverifikasi.`
      : '';
    setApplications((prev) => {
      const certNum = generateCertificateNumber(prev);
      return prev.map((app) => {
        if (app.id !== appId) return app;
        return {
          ...app,
          status: 'Selesai / Terbit',
          updatedAt: now,
          issuedAt: now,
          verifierName: officer.fullName,
          verifierNip: officer.nip,
          certificateNumber: certNum,
          certificateSigner: resolvedSigner,
          ...(substanceChecklist ? { substanceChecklist } : {}),
          revisionNote: undefined,
          documents: app.documents.map((d) => ({ ...d, verified: true })),
          timeline: [
            ...app.timeline,
            {
              id: `tl-${Date.now()}`,
              status: 'Selesai / Terbit',
              title: 'Tanda Bukti Resmi Diterbitkan',
              note:
                note.trim() ||
                `Pengesahan/pencatatan resmi diterbitkan dengan nomor surat ${certNum} dan TTE oleh ${resolvedSigner.fullName}.${substanceSummary}`,
              actor: `${officer.fullName} (${officer.position})`,
              actorNip: officer.nip,
              timestamp: now,
            },
          ],
        };
      });
    });
  };

  const addVerifier = (payload: Omit<VerifierOfficer, 'id'>): VerifierOfficer => {
    const newOfficer: VerifierOfficer = {
      ...payload,
      id: `off-${Date.now()}`,
    };
    setVerifiers((prev) => [...prev, newOfficer]);
    return newOfficer;
  };

  const updateVerifier = (id: string, patch: Partial<Omit<VerifierOfficer, 'id'>>) => {
    setVerifiers((prev) =>
      prev.map((officer) => (officer.id === id ? { ...officer, ...patch } : officer))
    );
  };

  const toggleVerifierStatus = (id: string) => {
    setVerifiers((prev) =>
      prev.map((officer) =>
        officer.id === id
          ? { ...officer, status: officer.status === 'Aktif' ? 'Nonaktif' : 'Aktif' }
          : officer
      )
    );
  };

  const updateCertificateSigner = (appId: string, signer: CertificateSigner) => {
    setApplications((prev) =>
      prev.map((app) =>
        app.id === appId ? { ...app, certificateSigner: signer } : app
      )
    );
  };

  const updatePkwtAgreement = (appId: string, pkwtAgreement: PkwtAgreementDetails) => {
    setApplications((prev) =>
      prev.map((app) => (app.id === appId ? { ...app, pkwtAgreement } : app))
    );
  };

  const updateSignerProfile = (
    authorityType: SignerAuthorityType,
    patch: Partial<Omit<SignerSpecimenProfile, 'id' | 'authorityType'>>
  ) => {
    setSignerProfiles((prev) => ({
      ...prev,
      [authorityType]: {
        ...prev[authorityType],
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const submitIkmSurvey = (entry: Omit<IkmSurveyEntry, 'id' | 'submittedAt'>) => {
    const newEntry: IkmSurveyEntry = {
      ...entry,
      id: `ikm-${Date.now()}`,
      submittedAt: new Date().toISOString(),
    };
    setIkmSurveys((prev) => [newEntry, ...prev]);
  };

  const clearAllTransactions = () => {
    setApplications([]);
    setIkmSurveys([]);
    try {
      localStorage.removeItem(STORAGE_APPS_KEY);
      localStorage.removeItem(STORAGE_IKM_KEY);
      localStorage.removeItem('simpati_hi_mesuji_apps_v2');
      localStorage.removeItem('simpati_hi_mesuji_ikm_v2');
    } catch {
      // Ignore
    }
  };

  const loadDemoData = () => {
    setApplications(DEMO_APPLICATIONS);
    setIkmSurveys(DEMO_IKM_SURVEYS);
  };

  return {
    applications,
    ikmSurveys,
    verifiers,
    activeVerifier,
    activeVerifierId,
    setActiveVerifierId,
    signerProfiles,
    updateSignerProfile,
    createApplication,
    resubmitRevision,
    saveChecklistDraft,
    returnForRevision,
    forwardToMediator,
    issueCertificate,
    updateCertificateSigner,
    updatePkwtAgreement,
    addVerifier,
    updateVerifier,
    toggleVerifierStatus,
    submitIkmSurvey,
    clearAllTransactions,
    loadDemoData,
  };
}
