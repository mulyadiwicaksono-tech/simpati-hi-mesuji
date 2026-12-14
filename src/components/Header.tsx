import { UserRole } from '../types/simpati';

interface HeaderProps {
  activeRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  applicantView: 'landing' | 'portal';
  onNavigateApplicantView: (view: 'landing' | 'portal', sectionId?: string) => void;
}

const ROLE_OPTIONS: { id: UserRole; label: string }[] = [
  { id: 'pemohon', label: 'Publik / Pemohon' },
  { id: 'verifikator', label: 'Verifikator HI' },
  { id: 'pimpinan', label: 'Pimpinan' },
];

export function Header({
  activeRole,
  onRoleChange,
  applicantView,
  onNavigateApplicantView,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            onRoleChange('pemohon');
            onNavigateApplicantView('landing');
          }}
          className="font-display text-lg font-extrabold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E6091]"
        >
          SIMPATI-HI
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          {activeRole === 'pemohon' ? (
            <>
              <button
                type="button"
                onClick={() => onNavigateApplicantView('landing')}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                  applicantView === 'landing'
                    ? 'border-[#0F2942] text-[#0F2942]'
                    : 'border-transparent hover:border-slate-300 hover:text-[#0F2942]'
                }`}
              >
                Beranda
              </button>
              <button
                type="button"
                onClick={() => onNavigateApplicantView('landing', 'pelacakan-berkas')}
                className="border-b-2 border-transparent py-1 whitespace-nowrap shrink-0 transition-colors hover:border-slate-300 hover:text-[#0F2942]"
              >
                Lacak Berkas
              </button>
              <button
                type="button"
                onClick={() => onNavigateApplicantView('landing', 'katalog-layanan')}
                className="border-b-2 border-transparent py-1 whitespace-nowrap shrink-0 transition-colors hover:border-slate-300 hover:text-[#0F2942]"
              >
                Layanan
              </button>
              <button
                type="button"
                onClick={() => onNavigateApplicantView('landing', 'informasi-regulasi')}
                className="border-b-2 border-transparent py-1 whitespace-nowrap shrink-0 transition-colors hover:border-slate-300 hover:text-[#0F2942]"
              >
                Regulasi
              </button>
              <button
                type="button"
                onClick={() => onNavigateApplicantView('portal')}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                  applicantView === 'portal'
                    ? 'border-[#0F2942] text-[#0F2942]'
                    : 'border-transparent hover:border-slate-300 hover:text-[#0F2942]'
                }`}
              >
                Portal Pemohon
              </button>
            </>
          ) : activeRole === 'verifikator' ? (
            <>
              <span className="text-sm font-semibold text-[#0F2942] whitespace-nowrap shrink-0">
                Meja Verifikator &amp; Mediator HI
              </span>
              <button
                type="button"
                onClick={() => {
                  onRoleChange('pemohon');
                  onNavigateApplicantView('landing');
                }}
                className="border-b-2 border-transparent py-1 text-slate-600 whitespace-nowrap shrink-0 transition-colors hover:border-slate-300 hover:text-[#0F2942]"
              >
                Beranda Publik
              </button>
            </>
          ) : (
            <>
              <span className="text-sm font-semibold text-[#0F2942] whitespace-nowrap shrink-0">
                Dasbor Eksekutif Pimpinan
              </span>
              <button
                type="button"
                onClick={() => {
                  onRoleChange('pemohon');
                  onNavigateApplicantView('landing');
                }}
                className="border-b-2 border-transparent py-1 text-slate-600 whitespace-nowrap shrink-0 transition-colors hover:border-slate-300 hover:text-[#0F2942]"
              >
                Beranda Publik
              </button>
            </>
          )}
        </nav>

        {/* Zone 3: Quick Role Switcher */}
        <div
          role="group"
          aria-label="Pengalih Peran Pengguna"
          className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1 shrink-0"
        >
          {ROLE_OPTIONS.map((role) => {
            const isActive = activeRole === role.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => onRoleChange(role.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-all sm:px-3 ${
                  isActive
                    ? 'bg-[#0F2942] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                {role.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact mobile navigation row for Pemohon */}
      {activeRole === 'pemohon' && (
        <div className="flex items-center gap-4 overflow-x-auto border-t border-slate-100 px-4 py-2 text-xs font-medium text-slate-600 md:hidden">
          <button
            type="button"
            onClick={() => onNavigateApplicantView('landing')}
            className={`whitespace-nowrap shrink-0 ${
              applicantView === 'landing' ? 'font-semibold text-[#0F2942]' : ''
            }`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => onNavigateApplicantView('landing', 'pelacakan-berkas')}
            className="whitespace-nowrap shrink-0"
          >
            Lacak Berkas
          </button>
          <button
            type="button"
            onClick={() => onNavigateApplicantView('landing', 'katalog-layanan')}
            className="whitespace-nowrap shrink-0"
          >
            5 Layanan
          </button>
          <button
            type="button"
            onClick={() => onNavigateApplicantView('portal')}
            className={`whitespace-nowrap shrink-0 ${
              applicantView === 'portal' ? 'font-semibold text-[#0F2942]' : ''
            }`}
          >
            Portal Pemohon
          </button>
        </div>
      )}
    </header>
  );
}
