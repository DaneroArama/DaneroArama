import { useCallback, useEffect, useRef, useState } from 'react';
import { CardDeckSection, type CardSelectPayload } from './components/CardDeckSection';
import { CardExpandOverlay } from './components/CardExpandOverlay';
import { FutureOracleOverlay } from './components/FutureOracleOverlay';
import { GardenBookIntro } from './components/GardenBookIntro';
import { PortfolioView } from './components/PortfolioView';
import { TopBar } from './components/TopBar';
import { TriptychIntro } from './components/TriptychIntro';
import { CONTENT, type ProjectItem } from './content/portfolio';
import { initSmoothScroll, scrollToSectionId, scrollToTop } from './lib/smoothScroll';

export default function App() {
  const [pastIntro, setPastIntro] = useState(false);
  const [expanded, setExpanded] = useState<CardSelectPayload | null>(null);
  const [oracleOpen, setOracleOpen] = useState(false);
  const [oracleOriginRect, setOracleOriginRect] = useState<DOMRect | null>(null);
  const introHeightRef = useRef(0);

  // Lenis smooth scrolling (respects prefers-reduced-motion internally)
  useEffect(() => initSmoothScroll(), []);

  const navigateToSection = useCallback((sectionId: string) => {
    scrollToSectionId(sectionId);
  }, []);

  const returnToTop = useCallback(() => {
    scrollToTop();
  }, []);

  const handleIntroMeasure = useCallback((h: number) => {
    introHeightRef.current = h;
  }, []);

  useEffect(() => {
    const onScroll = () => {
      // Keep TopBar hidden through the silent Garden intro and white hero reveal;
      // reveal it once the hero has mostly flipped from ivory to charcoal.
      const heroEl = document.getElementById('hero');
      if (heroEl) {
        const rect = heroEl.getBoundingClientRect();
        const scrollable = Math.max(1, heroEl.offsetHeight - window.innerHeight);
        const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
        setPastIntro(progress >= 0.86);
      } else {
        const introH = introHeightRef.current || window.innerHeight * 2.2;
        setPastIntro(window.scrollY >= introH * 0.85);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleOpenFutureOracle = useCallback((originRect: DOMRect) => {
    setOracleOriginRect(originRect);
    setOracleOpen(true);
  }, []);

  const handleCloseOracle = useCallback(() => {
    setOracleOpen(false);
    setOracleOriginRect(null);
  }, []);

  const handleConnectOracle = useCallback(() => {
    setOracleOpen(false);
    setOracleOriginRect(null);
    window.setTimeout(() => navigateToSection('contact'), 120);
  }, [navigateToSection]);

  const handleStepProject = useCallback((nextProject: ProjectItem) => {
    const cardEl = document.querySelector(`[data-card-id="${nextProject.id}"]`);
    const nextRect = cardEl ? cardEl.getBoundingClientRect() : null;
    setExpanded((prev) =>
      prev ? { project: nextProject, originRect: nextRect ?? prev.originRect } : null
    );
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#161616] text-[#ece5d5]">
      {/* Completely hidden during the silent 3D Garden Book intro */}
      <TopBar
        visible={pastIntro}
        onNavigateSection={navigateToSection}
        onReturnTop={returnToTop}
      />

      {/* 1. Monochrome silent 3D Garden Book intro with minimal scroll-down indicator */}
      <GardenBookIntro onSectionMeasure={handleIntroMeasure} />

      {/* 2. Restored monumental triptych poster Hero section */}
      <TriptychIntro />

      {/* 3. Packed deck -> upper half-semicircle rotating circular card wheel */}
      <CardDeckSection
        onSelectCard={(payload) => setExpanded(payload)}
        onOpenFutureOracle={handleOpenFutureOracle}
        activeProjectId={expanded?.project.id ?? null}
        oracleActive={oracleOpen}
      />

      {/* Poster-editorial Craft, Maker, and Summon spreads (no duplicate plates) */}
      <PortfolioView onReturnToGarden={returnToTop} />

      {/* Full-width & full-height FLIP expanding/shrinking card detail overlay */}
      <CardExpandOverlay
        project={expanded?.project ?? null}
        originRect={expanded?.originRect ?? null}
        allProjects={CONTENT.projects}
        onStepProject={handleStepProject}
        onCloseComplete={() => setExpanded(null)}
      />

      {/* Cinematic 22 Major Arcana 3-card Fortune Teller reading */}
      {oracleOpen && (
        <FutureOracleOverlay
          open={oracleOpen}
          originRect={oracleOriginRect}
          onClose={handleCloseOracle}
          onConnect={handleConnectOracle}
        />
      )}
    </div>
  );
}
