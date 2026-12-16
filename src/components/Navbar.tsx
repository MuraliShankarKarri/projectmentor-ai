import { useEffect, useState } from 'react';
import { LogOut, Menu, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types/project';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenAuth: (reason?: string) => void;
  onOpenProfile: () => void;
  savedCount: number;
}

const LANDING_SECTIONS = [
  { id: 'platform-features', label: 'Capabilities' },
  { id: 'how-it-works', label: 'Methodology' },
  { id: 'sample-blueprint', label: 'Sample Blueprint' },
  { id: 'impact', label: 'Standards' },
];

export function Navbar({
  currentView,
  onNavigate,
  onNavigateSection,
  onOpenAuth,
  onOpenProfile,
  savedCount,
}: NavbarProps) {
  const { user, studentProfile, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const displayName =
    studentProfile?.name || user?.displayName || user?.email?.split('@')[0] || 'Student';

  const handleSectionClick = (id: string) => {
    setMobileOpen(false);
    onNavigateSection(id);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#14173B] bg-[#1B1E4A] text-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onNavigate('home');
          }}
          className="flex items-center gap-3 text-left"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#AFAEA2]/40 bg-[#14173B]">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#D21319]" />
          </div>
          <div>
            <span className="font-display block text-sm font-bold tracking-tight text-white">
              AI Project Mentor
            </span>
            <span className="block font-mono text-[10px] uppercase tracking-widest text-[#AFAEA2]">
              Capstone Workspace
            </span>
          </div>
        </button>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {LANDING_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => handleSectionClick(sec.id)}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-[#EFEEE8]/85 transition-colors hover:bg-[#14173B] hover:text-white"
            >
              {sec.label}
            </button>
          ))}
          <span className="mx-1.5 h-4 w-px bg-[#AFAEA2]/25" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onNavigate('generator')}
            className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              currentView === 'generator'
                ? 'bg-[#14173B] text-white'
                : 'text-[#EFEEE8]/85 hover:bg-[#14173B] hover:text-white'
            }`}
          >
            Idea Generator
            {currentView === 'generator' && (
              <span className="absolute right-3 bottom-0 left-3 h-0.5 bg-[#D21319]" />
            )}
          </button>
        </nav>

        {/* Desktop Right Controls */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {user ? (
            <>
              <button
                type="button"
                onClick={onOpenProfile}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#AFAEA2]/30 bg-[#14173B] px-3 py-1.5 text-xs font-medium text-[#EFEEE8] transition-colors hover:border-[#AFAEA2]/60 hover:text-white"
              >
                <UserIcon className="h-3.5 w-3.5 text-[#AFAEA2]" />
                <span className="max-w-[110px] truncate">{displayName}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  currentView === 'dashboard'
                    ? 'bg-[#D21319] text-white'
                    : 'bg-[#D21319] text-white hover:bg-[#B50F15]'
                }`}
              >
                <span>My Dashboard</span>
                {savedCount > 0 && (
                  <span className="rounded bg-[#1B1E4A]/35 px-1.5 py-0.5 font-mono text-[10px]">
                    {savedCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => void logout()}
                aria-label="Sign out"
                title="Sign out"
                className="rounded-md border border-[#AFAEA2]/25 p-2 text-[#AFAEA2] transition-colors hover:border-[#AFAEA2]/50 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth()}
                className="rounded-md border border-[#AFAEA2]/35 px-3.5 py-1.5 text-xs font-medium text-[#EFEEE8] transition-colors hover:border-white hover:text-white"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => onNavigate('generator')}
                className="rounded-lg bg-[#D21319] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B50F15]"
              >
                Start Blueprint
              </button>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="rounded-md border border-[#AFAEA2]/30 p-2 text-[#EFEEE8] hover:text-white lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#14173B] bg-[#14173B] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {LANDING_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleSectionClick(sec.id)}
                className="rounded-md px-3 py-2 text-left text-sm font-medium text-[#EFEEE8] hover:bg-[#1B1E4A]"
              >
                {sec.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigate('generator');
              }}
              className="rounded-md px-3 py-2 text-left text-sm font-medium text-white hover:bg-[#1B1E4A]"
            >
              Idea Generator
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#AFAEA2]/20 pt-4">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate('dashboard');
                  }}
                  className="rounded-lg bg-[#D21319] px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  My Dashboard ({savedCount})
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenProfile();
                    }}
                    className="rounded-md border border-[#AFAEA2]/30 px-3 py-2 text-xs font-medium text-[#EFEEE8]"
                  >
                    Academic Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void logout();
                    }}
                    className="rounded-md border border-[#AFAEA2]/30 px-3 py-2 text-xs font-medium text-[#EFEEE8]"
                  >
                    Sign Out
                  </button>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth();
                  }}
                  className="rounded-md border border-[#AFAEA2]/30 px-4 py-2.5 text-sm font-medium text-[#EFEEE8]"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate('generator');
                  }}
                  className="rounded-lg bg-[#D21319] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Start Blueprint
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
