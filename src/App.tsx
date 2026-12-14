import { useEffect, useState } from 'react';
import { ApplicantPortal } from './components/ApplicantPortal';
import { CertificateModal } from './components/CertificateModal';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { Header } from './components/Header';
import { PkwtAgreementModal } from './components/PkwtAgreementModal';
import { PublicLanding } from './components/PublicLanding';
import { ValidationPage } from './components/ValidationPage';
import { VerifierDashboard } from './components/VerifierDashboard';
import { useSimpatiStore } from './hooks/useSimpatiStore';
import { ServiceApplication, ServiceCode, UserRole } from './types/simpati';

function readValidationRouteState(): { isValidation: boolean; query: string } {
  if (typeof window === 'undefined') {
    return { isValidation: false, query: '' };
  }
  const isValidation = window.location.pathname.replace(/\/+$/, '') === '/validasi';
  const params = new URLSearchParams(window.location.search);
  const query = params.get('reg') ?? params.get('token') ?? '';
  return { isValidation, query };
}

export default function App() {
  const {
    applications,
    ikmSurveys,
    verifiers,
    activeVerifier,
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
  } = useSimpatiStore();

  const [activeRole, setActiveRole] = useState<UserRole>('pemohon');
  const [applicantView, setApplicantView] = useState<'landing' | 'portal'>('landing');
  const [portalInitialTab, setPortalInitialTab] = useState<'riwayat' | 'ajukan'>('riwayat');
  const [preselectedService, setPreselectedService] = useState<ServiceCode>('PP');
  const [certificateTarget, setCertificateTarget] = useState<ServiceApplication | null>(null);
  const [pkwtTarget, setPkwtTarget] = useState<ServiceApplication | null>(null);

  const initialRoute = readValidationRouteState();
  const [isValidationRoute, setIsValidationRoute] = useState(initialRoute.isValidation);
  const [validationQuery, setValidationQuery] = useState(initialRoute.query);

  useEffect(() => {
    const handlePopState = () => {
      const state = readValidationRouteState();
      setIsValidationRoute(state.isValidation);
      setValidationQuery(state.query);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToValidation = (regOrQuery: string, token?: string) => {
    const params = new URLSearchParams();
    if (regOrQuery) params.set('reg', regOrQuery);
    if (token) params.set('token', token);
    const qs = params.toString();
    const targetUrl = qs ? `/validasi?${qs}` : '/validasi';
    window.history.pushState({}, '', targetUrl);
    setCertificateTarget(null);
    setPkwtTarget(null);
    setIsValidationRoute(true);
    setValidationQuery(regOrQuery);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateBackFromValidation = () => {
    window.history.pushState({}, '', '/');
    setIsValidationRoute(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateApplicantView = (view: 'landing' | 'portal', sectionId?: string) => {
    setActiveRole('pemohon');
    setApplicantView(view);
    if (view === 'portal') {
      setPortalInitialTab('riwayat');
    }
    if (sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStartApplication = (serviceCode?: ServiceCode) => {
    setActiveRole('pemohon');
    setApplicantView('portal');
    setPortalInitialTab('ajukan');
    if (serviceCode) {
      setPreselectedService(serviceCode);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const liveCertificateTarget = certificateTarget
    ? applications.find((a) => a.id === certificateTarget.id) ?? certificateTarget
    : null;

  const livePkwtTarget = pkwtTarget
    ? applications.find((a) => a.id === pkwtTarget.id) ?? pkwtTarget
    : null;

  if (isValidationRoute) {
    return (
      <ValidationPage
        applications={applications}
        initialQuery={validationQuery}
        onSearchQuery={(q) => navigateToValidation(q)}
        onBackToApp={navigateBackFromValidation}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F2942]">
      <Header
        activeRole={activeRole}
        onRoleChange={(role) => {
          setActiveRole(role);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        applicantView={applicantView}
        onNavigateApplicantView={handleNavigateApplicantView}
      />

      <main>
        {activeRole === 'pemohon' && applicantView === 'landing' && (
          <PublicLanding
            applications={applications}
            onStartApplication={handleStartApplication}
            onOpenPortal={() => {
              setApplicantView('portal');
              setPortalInitialTab('riwayat');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onViewCertificate={(app) => setCertificateTarget(app)}
          />
        )}

        {activeRole === 'pemohon' && applicantView === 'portal' && (
          <ApplicantPortal
            applications={applications}
            initialTab={portalInitialTab}
            preselectedService={preselectedService}
            onCreateApplication={createApplication}
            onResubmitRevision={resubmitRevision}
            onViewCertificate={(app) => setCertificateTarget(app)}
            onViewPkwtAgreement={(app) => setPkwtTarget(app)}
            onSubmitIkm={submitIkmSurvey}
          />
        )}

        {activeRole === 'verifikator' && (
          <VerifierDashboard
            applications={applications}
            verifiers={verifiers}
            activeVerifier={activeVerifier}
            onSelectActiveVerifier={setActiveVerifierId}
            onAddVerifier={addVerifier}
            onUpdateVerifier={updateVerifier}
            onToggleVerifierStatus={toggleVerifierStatus}
            onSaveChecklistDraft={saveChecklistDraft}
            onReturnForRevision={returnForRevision}
            onForwardToMediator={forwardToMediator}
            onIssueCertificate={issueCertificate}
            onViewCertificate={(app) => setCertificateTarget(app)}
            onViewPkwtAgreement={(app) => setPkwtTarget(app)}
            signerProfiles={signerProfiles}
          />
        )}

        {activeRole === 'pimpinan' && (
          <ExecutiveDashboard
            applications={applications}
            ikmSurveys={ikmSurveys}
            signerProfiles={signerProfiles}
            onUpdateSignerProfile={updateSignerProfile}
            onSubmitIkm={submitIkmSurvey}
            onClearAllTransactions={clearAllTransactions}
            onLoadDemoData={loadDemoData}
          />
        )}
      </main>

      <CertificateModal
        application={liveCertificateTarget}
        signerProfiles={signerProfiles}
        onUpdateSigner={updateCertificateSigner}
        onOpenValidation={(reg, token) => navigateToValidation(reg, token)}
        onClose={() => setCertificateTarget(null)}
      />

      <PkwtAgreementModal
        application={livePkwtTarget}
        signerProfiles={signerProfiles}
        onUpdatePkwtAgreement={updatePkwtAgreement}
        onOpenValidation={(reg, token) => navigateToValidation(reg, token)}
        onClose={() => setPkwtTarget(null)}
      />
    </div>
  );
}
