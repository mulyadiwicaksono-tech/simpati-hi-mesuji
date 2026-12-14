export type UserRole = 'pemohon' | 'verifikator' | 'pimpinan';

export type ServiceCode = 'PP' | 'PKB' | 'PKWT' | 'LKS' | 'MEDIASI';

export type ApplicationStatus =
  | 'Diterima'
  | 'Verifikasi Administrasi'
  | 'Perbaikan Berkas'
  | 'Telaah & Mediasi Substansi'
  | 'Selesai / Terbit';

export type KecamatanMesuji =
  | 'Simpang Pematang'
  | 'Way Serdang'
  | 'Tanjung Raya'
  | 'Mesuji'
  | 'Mesuji Timur'
  | 'Panca Jaya'
  | 'Rawa Jitu Utara';

export type DocumentCheckDecision = 'Belum Diperiksa' | 'Sesuai' | 'Tidak Sesuai';

export interface DocumentChecklistItem {
  requirementLabel: string;
  decision: DocumentCheckDecision;
  note: string;
}

export interface VerifierOfficer {
  id: string;
  fullName: string;
  nip: string;
  position: string;
  status: 'Aktif' | 'Nonaktif';
}

export interface ServiceCatalogItem {
  code: ServiceCode;
  title: string;
  shortTitle: string;
  description: string;
  slaDays: number;
  legalBasis: string;
  requiredDocuments: string[];
}

export interface UploadedDocument {
  id: string;
  name: string;
  requirementLabel: string;
  sizeLabel: string;
  uploadedAt: string;
  verified: boolean;
}

export interface TimelineStep {
  id: string;
  status: ApplicationStatus;
  title: string;
  note: string;
  actor: string;
  actorNip?: string;
  timestamp: string;
}

export type SignerAuthorityType = 'an_kepala_dinas' | 'kepala_dinas';

export type SignatureMethod = 'qr_only' | 'image_only' | 'qr_and_image';

export interface CertificateSigner {
  authorityType: SignerAuthorityType;
  positionLines: string[];
  fullName: string;
  rank: string;
  nip: string;
  signatureMethod?: SignatureMethod;
  signatureImageDataUrl?: string;
  signatureImageScale?: number;
}

export interface SignerSpecimenProfile {
  id: SignerAuthorityType;
  label: string;
  authorityType: SignerAuthorityType;
  positionLines: string[];
  fullName: string;
  rank: string;
  nip: string;
  signatureImageDataUrl?: string;
  signatureImageScale: number;
  updatedAt?: string;
}

export interface SubstanceChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface PkwtAgreementDetails {
  agreementDate: string;
  agreementLocation: string;
  employerSignerName: string;
  employerSignerRole: string;
  employerSignatureDataUrl?: string;
  workerSignerName: string;
  workerSignatureDataUrl?: string;
  jobPosition?: string;
  contractDurationLabel?: string;
}

export interface ServiceApplication {
  id: string;
  registrationNumber: string;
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
  status: ApplicationStatus;
  submittedAt: string;
  updatedAt: string;
  documents: UploadedDocument[];
  documentChecklist?: DocumentChecklistItem[];
  substanceChecklist?: SubstanceChecklistItem[];
  pkwtAgreement?: PkwtAgreementDetails;
  revisionNote?: string;
  certificateNumber?: string;
  issuedAt?: string;
  verifierName?: string;
  verifierNip?: string;
  certificateSigner?: CertificateSigner;
  timeline: TimelineStep[];
  onTimeSla: boolean;
}

export interface IkmSurveyEntry {
  id: string;
  respondentName: string;
  serviceCode: ServiceCode;
  prosedur: number; // 1-4 scale converted to 25-100
  kecepatan: number;
  kompetensi: number;
  saranaDigital: number;
  comment: string;
  submittedAt: string;
}

export interface RegulationItem {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  scope: string;
  isPrimary?: boolean;
  compliancePoints?: string[];
}
