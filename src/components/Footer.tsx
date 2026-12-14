import { ArrowUpRight, Github, Linkedin, Mail } from 'lucide-react';

const OWNER_NAME = 'Murali Shankar Karri';
const OWNER_EMAIL = 'muralishankar713@gmail.com';
const LINKEDIN_URL = 'https://www.linkedin.com/in/murali-shankar-karri-1600a3389/';
const GITHUB_URL = 'https://github.com/MuraliShankarKarri/';

export function Footer() {
  return (
    <footer className="no-print w-full">
      {/* SECTION A — Social Connection Area */}
      <div className="border-t border-[#E5E3DA] bg-[#F7F6F1]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <div className="text-center sm:text-left">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1B1E4A]">
              CONNECT WITH ME
            </h2>
            <p className="mt-1 text-xs text-[#686979]">
              Reach out for collaboration, feedback, or engineering discussions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Murali Shankar Karri on LinkedIn"
              title="LinkedIn"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#1B1E4A] bg-[#1B1E4A] text-[#FFFFFF] transition-colors duration-150 hover:border-[#D21319] hover:bg-[#D21319]"
            >
              <Linkedin className="h-4 w-4" />
            </a>

            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Murali Shankar Karri on GitHub"
              title="GitHub"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#1B1E4A] bg-[#1B1E4A] text-[#FFFFFF] transition-colors duration-150 hover:border-[#D21319] hover:bg-[#D21319]"
            >
              <Github className="h-4 w-4" />
            </a>

            <a
              href={`mailto:${OWNER_EMAIL}`}
              aria-label={`Email ${OWNER_EMAIL}`}
              title={`Email ${OWNER_EMAIL}`}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#1B1E4A] bg-[#1B1E4A] text-[#FFFFFF] transition-colors duration-150 hover:border-[#D21319] hover:bg-[#D21319]"
            >
              <Mail className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>

      {/* SECTION B — Main Navy Footer */}
      <div className="bg-[#1B1E4A] text-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
            {/* Column 1: BRAND */}
            <div className="lg:col-span-5">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#AFAEA2]/35 bg-[#14173B]">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#D21319]" />
                </div>
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#FFFFFF]">
                  AI PROJECT MENTOR
                </h3>
              </div>
              <div className="mt-3 h-0.5 w-10 bg-[#D21319]" aria-hidden="true" />
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#AFAEA2]">
                An intelligent platform to help students plan, build and improve their AI projects.
              </p>
            </div>

            {/* Column 2: OWNER */}
            <div className="lg:col-span-2">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-widest text-[#FFFFFF]">
                OWNER
              </h3>
              <p className="mt-3 text-sm font-medium text-[#AFAEA2]">{OWNER_NAME}</p>
            </div>

            {/* Column 3: CONTACT */}
            <div className="lg:col-span-3">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-widest text-[#FFFFFF]">
                CONTACT
              </h3>
              <div className="mt-3">
                <a
                  href={`mailto:${OWNER_EMAIL}`}
                  className="inline-flex max-w-full cursor-pointer items-center gap-2 break-all text-sm text-[#AFAEA2] transition-colors duration-150 hover:text-[#D21319]"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#FFFFFF]" />
                  <span className="break-all">{OWNER_EMAIL}</span>
                </a>
              </div>
            </div>

            {/* Column 4: CONNECT */}
            <div className="lg:col-span-2">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-widest text-[#FFFFFF]">
                CONNECT
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li>
                  <a
                    href={LINKEDIN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex cursor-pointer items-center gap-1.5 text-[#AFAEA2] transition-colors duration-150 hover:text-[#D21319]"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-75 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </li>
                <li>
                  <a
                    href={GITHUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex cursor-pointer items-center gap-1.5 text-[#AFAEA2] transition-colors duration-150 hover:text-[#D21319]"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-75 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Copyright Divider & Notice */}
          <div className="mt-10 border-t border-[#2E326E] pt-6 text-center text-xs leading-relaxed text-[#AFAEA2]">
            <p>© 2026 AI Project Mentor. All rights reserved.</p>
            <p className="mt-1">Created and maintained by {OWNER_NAME}.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
