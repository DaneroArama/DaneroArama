import { CONTENT } from '../content/portfolio';

interface TopBarProps {
  visible: boolean;
  onNavigateSection: (sectionId: string) => void;
  onReturnTop: () => void;
}

export function TopBar({ visible, onNavigateSection, onReturnTop }: TopBarProps) {
  return (
    <header
      aria-hidden={!visible}
      className={`fixed top-0 left-0 right-0 z-40 border-b border-[#ece5d5]/18 bg-[#161616]/94 transition-all duration-300 ${
        visible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : '-translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="flex h-14 w-full items-center justify-between gap-6 px-5 sm:px-10 lg:px-14">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onReturnTop();
          }}
          className="da-editorial text-sm sm:text-base font-bold uppercase tracking-[0.14em] text-[#ece5d5] whitespace-nowrap shrink-0 hover:opacity-80"
        >
          {CONTENT.brand}
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 da-mono text-[11px] uppercase tracking-[0.2em] text-[#c5bca8]"
        >
          <a
            href="#deck"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('deck');
            }}
            className="hover:text-[#ece5d5] whitespace-nowrap transition-colors"
          >
            Deck
          </a>
          <a
            href="#craft"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('craft');
            }}
            className="hover:text-[#ece5d5] whitespace-nowrap transition-colors"
          >
            Craft
          </a>
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('about');
            }}
            className="hover:text-[#ece5d5] whitespace-nowrap transition-colors"
          >
            Maker
          </a>
        </nav>

        <button
          type="button"
          onClick={() => onNavigateSection('contact')}
          className="border border-[#ece5d5]/65 px-4 py-1.5 da-mono text-[11px] uppercase tracking-[0.2em] text-[#ece5d5] hover:bg-[#ece5d5] hover:text-[#161616] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Contact
        </button>
      </div>
    </header>
  );
}
