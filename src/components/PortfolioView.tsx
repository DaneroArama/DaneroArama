import { Fragment, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowUp, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { CONTENT } from '../content/portfolio';
import summonConnection from '../assets/images/summon-connection.webp';
import {
  CelestialStar,
  EclipseDisc,
  EditorialBarcode,
  OrbitalGlobe,
  PosterFrame,
} from './EditorialSigils';

interface PortfolioViewProps {
  onReturnToGarden: () => void;
}

function revealDelay(ms: number): CSSProperties {
  return { '--reveal-delay': `${ms}ms` } as CSSProperties;
}

/**
 * Splits an editorial headline into individually animated words. The parent
 * carries data-reveal="split", so the IntersectionObserver in PortfolioView
 * starts the staggered rise/blur-in when the heading scrolls into view.
 */
function SplitWords({
  text,
  delay = 0,
  step = 60,
}: {
  text: string;
  delay?: number;
  step?: number;
}) {
  const words = text.split(' ');
  return (
    <span className="da-reveal da-split" data-reveal="split" style={revealDelay(delay)}>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          <span
            className="da-split-word"
            style={{ '--word-delay': `${index * step}ms` } as CSSProperties}
          >
            {word}
          </span>
          {index < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </span>
  );
}

export function PortfolioView({ onReturnToGarden }: PortfolioViewProps) {
  const rootRef = useRef<HTMLElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const sendingRef = useRef(false);

  // Scroll-triggered text/micro reveals for every [data-reveal] element.
  // Reduced-motion users get the content immediately (CSS also forces it).
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (!nodes.length) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((node) => node.classList.add('is-inview'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-inview');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sendingRef.current) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMsg = message.trim();
    setSubmittedName(null);

    if (!trimmedName || trimmedName.length > 100) {
      setError('Enter your name (up to 100 characters).');
      return;
    }
    if (trimmedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Enter a valid email.');
      return;
    }
    if (trimmedMsg.length < 6 || trimmedMsg.length > 5000) {
      setError('Write a message between 6 and 5,000 characters.');
      return;
    }

    const formId = import.meta.env.VITE_FORMSPREE_FORM_ID?.trim();
    if (!formId || !/^[a-zA-Z0-9]+$/.test(formId)) {
      setError('The contact form is not available yet. Please use the email or LinkedIn link.');
      return;
    }

    const form = e.currentTarget;
    const data = new FormData(form);
    data.set('name', trimmedName);
    data.set('email', trimmedEmail);
    data.set('message', trimmedMsg);

    sendingRef.current = true;
    setIsSending(true);
    setError('');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(`https://formspree.io/f/${formId}`, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });

      if (!response.ok) {
        setError(
          response.status === 429
            ? 'Too many messages right now. Please try again later or email me directly.'
            : 'Your message could not be submitted. Please try again or use the email link.'
        );
        return;
      }

      setSubmittedName(trimmedName);
      setName('');
      setEmail('');
      setMessage('');
      form.reset();
    } catch {
      setError('Unable to confirm submission. Please check your connection or use the email link.');
    } finally {
      window.clearTimeout(timeout);
      sendingRef.current = false;
      setIsSending(false);
    }
  };

  return (
    <main ref={rootRef} className="relative z-20 w-full">
      {/* SPREAD 2 — MUSEUM POSTER GRID (Three Arms of the Vanguard) */}
      <section
        id="craft"
        className="da-grain w-full px-4 py-16 sm:px-8 sm:py-24 lg:px-14"
      >
        <PosterFrame className="w-full overflow-hidden bg-[#171716]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left vertical monumental rail */}
            <div className="hidden lg:flex lg:col-span-2 flex-col justify-between border-r border-[#ece5d5]/24">
              <div className="flex h-44 items-center justify-center border-b border-[#ece5d5]/24 p-6">
                <div className="da-reveal" data-reveal="scale" style={revealDelay(60)}>
                  <CelestialStar
                    points={8}
                    className="da-micro-spin-slow h-24 w-24 text-[#ece5d5]"
                  />
                </div>
              </div>
              <div className="flex flex-1 items-center justify-center py-10">
                <span
                  data-reveal="left"
                  style={revealDelay(140)}
                  className="da-reveal da-vertical-text da-editorial text-7xl font-bold uppercase tracking-[0.12em] text-[#ece5d5] rotate-180"
                >
                  Craft
                </span>
              </div>
              <div
                data-reveal="fade"
                style={revealDelay(220)}
                className="da-reveal border-t border-[#ece5d5]/24 py-4 text-center da-mono text-[10px] uppercase tracking-[0.26em] text-[#a69f90]"
              >
                01 · 03
              </div>
            </div>

            {/* Center archival narrative & real 3-service breakdown */}
            <div className="lg:col-span-8 flex flex-col justify-between">
              <div className="border-b border-[#ece5d5]/24 px-6 py-8 sm:px-12 sm:py-10 text-center space-y-3">
                <p
                  data-reveal="fade"
                  className="da-reveal da-mono text-[10px] uppercase tracking-[0.26em] text-[#9e9788]"
                >
                  Frontend · Full-Stack Capable
                </p>
                <h2 className="da-editorial text-3xl sm:text-5xl font-bold uppercase tracking-[0.04em] text-[#ece5d5]">
                  <SplitWords text="Three Arms of the Vanguard" delay={80} step={65} />
                </h2>
                <span
                  aria-hidden="true"
                  data-reveal="line"
                  style={revealDelay(420)}
                  className="da-reveal mx-auto block h-px w-20 bg-[#ece5d5]/35 sm:w-28"
                />
              </div>

              {/* Archival dark halftone focal plate */}
              <div
                data-reveal="image"
                style={revealDelay(120)}
                className="da-reveal relative h-64 sm:h-80 lg:h-96 overflow-hidden border-b border-[#ece5d5]/24 bg-[#1c1c1b]"
              >
                <img
                  src="/src/assets/images/uxmm_showcase_1798533608089.jpg"
                  alt="Minimalist dark futuristic web interface showcase"
                  referrerPolicy="no-referrer"
                  className="da-reveal-img h-full w-full object-cover grayscale contrast-125 brightness-82"
                />
                <div className="da-halftone-fine pointer-events-none absolute inset-0" />
                <div className="da-plate-scan" aria-hidden="true" />
                <CelestialStar
                  points={4}
                  className="da-micro-twinkle pointer-events-none absolute left-[12%] top-[18%] z-10 h-3 w-3 text-[#ece5d5]/75"
                />
                <CelestialStar
                  points={4}
                  className="da-micro-twinkle da-micro-twinkle-late pointer-events-none absolute right-[14%] bottom-[20%] z-10 h-2.5 w-2.5 text-[#ece5d5]/60"
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="da-micro-float block">
                    <OrbitalGlobe className="w-40 sm:w-56 text-[#ece5d5]/85 drop-shadow-[0_4px_20px_rgba(0,0,0,0.7)]" />
                  </span>
                </div>
              </div>

              {/* 3-column real engineering services — aligned rows + hover micro-motion */}
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#ece5d5]/22">
                {CONTENT.services.map((s, index) => (
                  <div
                    key={s.id}
                    data-reveal="fade"
                    style={revealDelay(120 + index * 110)}
                    className="da-reveal da-service-card p-6 sm:p-8 flex flex-col gap-5"
                  >
                    <div className="flex items-center justify-between gap-4 da-mono text-[10px] uppercase tracking-[0.24em] text-[#9b9589]">
                      <span className="da-service-index">{s.index}</span>
                      <span className="text-[#756f63]">{s.discipline}</span>
                    </div>
                    <div className="space-y-2.5">
                      <h3 className="da-service-title da-editorial text-xl sm:text-2xl font-bold uppercase text-[#ece5d5]">
                        {s.title}
                      </h3>
                      <p className="da-service-desc da-italic text-base text-[#d5cdbc] leading-snug">
                        {s.description}
                      </p>
                    </div>
                    <p className="mt-auto da-mono text-[10px] uppercase tracking-[0.16em] text-[#a69f90] pt-3 border-t border-[#ece5d5]/15">
                      {s.focus}
                    </p>
                  </div>
                ))}
              </div>

              {/* Quiet performance optimization bar */}
              <div
                data-reveal="fade"
                style={revealDelay(160)}
                className="da-reveal border-t border-[#ece5d5]/22 px-6 py-3.5 text-center da-mono text-[10px] uppercase tracking-[0.22em] text-[#a69f90]"
              >
                {CONTENT.servicesFootnote}
              </div>
            </div>

            {/* Right vertical monumental rail */}
            <div className="hidden lg:flex lg:col-span-2 flex-col justify-between border-l border-[#ece5d5]/24">
              <div
                data-reveal="fade"
                style={revealDelay(180)}
                className="da-reveal border-b border-[#ece5d5]/24 py-4 text-center da-mono text-[10px] uppercase tracking-[0.26em] text-[#a69f90]"
              >
                Yangon
              </div>
              <div className="flex flex-1 items-center justify-center py-10">
                <span
                  data-reveal="right"
                  style={revealDelay(200)}
                  className="da-reveal da-vertical-text da-editorial text-7xl font-bold uppercase tracking-[0.12em] text-[#ece5d5]"
                >
                  Build
                </span>
              </div>
              <div className="flex h-44 items-center justify-center border-t border-[#ece5d5]/24 p-6">
                <div className="da-reveal" data-reveal="scale" style={revealDelay(100)}>
                  <EclipseDisc
                    className="da-micro-spin-rev h-24 w-24 text-[#ece5d5]"
                  />
                </div>
              </div>
            </div>
          </div>
        </PosterFrame>
      </section>

      {/* SPREAD 3 — INVERTED BONE-IVORY POSTER (About, Experience & Stack) */}
      <section
        id="about"
        className="w-full bg-[#ece5d5] text-[#171614] px-4 py-16 sm:px-8 sm:py-24 lg:px-14"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 space-y-8">
            <div
              data-reveal="image"
              className="da-reveal relative overflow-hidden rounded-t-full border border-[#171614]/30 aspect-[4/5] max-h-[520px] mx-auto w-full bg-[#d8d0be]"
            >
              <img
                src={CONTENT.about.image}
                alt={CONTENT.about.imageAlt}
                referrerPolicy="no-referrer"
                className="da-reveal-img h-full w-full object-cover grayscale contrast-115 sepia-[.12]"
              />
              <div className="da-halftone-fine pointer-events-none absolute inset-0 opacity-45" />
              <div className="da-plate-scan opacity-60" aria-hidden="true" />
            </div>

            {/* Real portfolio stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-y-5 gap-x-6 border-t border-[#171614]/25 pt-6">
              {CONTENT.stats.map((stat, index) => (
                <div
                  key={stat.label}
                  data-reveal="fade"
                  style={revealDelay(index * 80)}
                  className="da-reveal da-stat space-y-1"
                >
                  <p className="da-stat-value da-editorial text-3xl sm:text-4xl font-bold leading-none text-[#171614]">
                    {stat.value}
                  </p>
                  <p className="da-mono text-[10px] uppercase tracking-[0.18em] text-[#5c5548]">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-8">
            <div
              data-reveal="fade"
              className="da-reveal flex items-center gap-3 da-mono text-[10px] uppercase tracking-[0.26em] text-[#5c5548]"
            >
              <CelestialStar
                points={4}
                className="da-micro-pulse h-4 w-4 text-[#171614]"
              />
              <span>Maker · {CONTENT.location}</span>
            </div>

            <h2 className="da-poster text-4xl sm:text-6xl lg:text-7xl uppercase leading-[0.94] text-[#171614]">
              <SplitWords text="Danero Arama" delay={60} step={90} />
            </h2>

            <p
              data-reveal="fade"
              style={revealDelay(120)}
              className="da-reveal da-serif text-xl sm:text-2xl leading-relaxed text-[#2d2a24] max-w-2xl"
            >
              {CONTENT.about.bio}
            </p>

            {/* Real experience timeline */}
            <div className="border-t border-[#171614]/25 pt-6 space-y-4">
              <p data-reveal="fade" className="da-reveal da-mono text-[10px] uppercase tracking-[0.24em] text-[#5c5548]">
                01 · Experience
              </p>
              {CONTENT.experience.map((exp, index) => (
                <div
                  key={exp.id}
                  data-reveal="fade"
                  style={revealDelay(80 + index * 90)}
                  className="da-reveal da-exp-row grid grid-cols-1 sm:grid-cols-12 items-start gap-x-6 gap-y-2 border-b border-[#171614]/15 pb-5"
                >
                  <div className="sm:col-span-4 space-y-1.5">
                    <p className="da-mono text-[10px] uppercase tracking-[0.16em] text-[#5c5548]">
                      {exp.period}
                    </p>
                    <p className="da-editorial text-lg font-bold uppercase text-[#171614]">
                      {exp.company}
                    </p>
                  </div>
                  <div className="sm:col-span-8 space-y-1.5">
                    <p className="da-mono text-[10px] uppercase tracking-[0.18em] text-[#3f3a31]">
                      {exp.role} · {exp.mode}
                    </p>
                    <p className="da-italic text-base text-[#2d2a24] leading-snug">
                      {exp.summary}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Education & Languages */}
            <div>
              <p data-reveal="fade" className="da-reveal da-mono text-[10px] uppercase tracking-[0.24em] text-[#5c5548] mb-6">
                02 · Education
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-b border-[#171614]/20 pb-6">
                <div
                  data-reveal="fade"
                  style={revealDelay(60)}
                  className="da-reveal space-y-1.5"
                >
                  <p className="da-mono text-[10px] uppercase tracking-[0.22em] text-[#5c5548]">
                    Education
                  </p>
                  <p className="da-editorial text-lg font-bold uppercase text-[#171614]">
                    {CONTENT.education.school}
                  </p>
                  <p className="da-italic text-base text-[#2d2a24]">
                    {CONTENT.education.degree} · {CONTENT.education.expected}
                  </p>
                </div>
                <div
                  data-reveal="fade"
                  style={revealDelay(130)}
                  className="da-reveal space-y-1.5"
                >
                  <p className="da-mono text-[10px] uppercase tracking-[0.22em] text-[#5c5548]">
                    Languages
                  </p>
                  <ul className="space-y-1.5">
                    {CONTENT.languages.map((language) => (
                      <li
                        key={language.name}
                        className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-[#171614]/10 pb-1 last:border-b-0 last:pb-0"
                      >
                        <span className="da-italic text-base text-[#2d2a24]">
                          {language.name}
                        </span>
                        <span className="da-mono text-[9px] uppercase tracking-[0.16em] text-[#5c5548]">
                          {language.level}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Complete real tech stack */}
            <div className="space-y-4">
              <p data-reveal="fade" className="da-reveal da-mono text-[10px] uppercase tracking-[0.24em] text-[#5c5548]">
                03 · Tech Stack
              </p>
              <p
                data-reveal="fade"
                style={revealDelay(60)}
                className="da-reveal da-mono text-[10px] uppercase tracking-[0.22em] text-[#5c5548]"
              >
                Frontend
              </p>
              <ul
                data-reveal="fade"
                style={revealDelay(90)}
                className="da-reveal flex flex-wrap items-center gap-x-3 gap-y-2 da-mono text-[11px] uppercase tracking-[0.18em] text-[#171614]"
              >
                {CONTENT.coreStack.map((item, index) => (
                  <li key={item} className="inline-flex items-center gap-3">
                    <span>{item}</span>
                    {index < CONTENT.coreStack.length - 1 && (
                      <span className="text-[#171614]/30" aria-hidden="true">
                        ·
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p
                data-reveal="fade"
                style={revealDelay(120)}
                className="da-reveal da-mono text-[10px] uppercase tracking-[0.22em] text-[#5c5548] pt-2"
              >
                Backend &amp; APIs
              </p>
              <ul
                data-reveal="fade"
                style={revealDelay(150)}
                className="da-reveal flex flex-wrap items-center gap-x-3 gap-y-2 da-mono text-[11px] uppercase tracking-[0.18em] text-[#171614]"
              >
                {CONTENT.backendStack.map((item, index) => (
                  <li key={item} className="inline-flex items-center gap-3">
                    <span>{item}</span>
                    {index < CONTENT.backendStack.length - 1 && (
                      <span className="text-[#171614]/30" aria-hidden="true">
                        ·
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* SPREAD 4 — ROUNDED HAIRLINE FINAL POSTER (Contact / Summon) */}
      <section
        id="contact"
        className="da-grain w-full px-4 py-16 sm:px-8 sm:py-24 lg:px-14"
      >
        <PosterFrame rounded className="relative overflow-hidden bg-black">
          <div aria-hidden="true" className="da-contact-art pointer-events-none absolute inset-0 overflow-hidden">
            <img
              src={summonConnection}
              alt=""
              referrerPolicy="no-referrer"
              className="da-contact-bg absolute inset-0 h-full w-full object-cover opacity-25 grayscale contrast-125"
            />
          </div>
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 p-8 sm:p-14 lg:p-20 items-center">
            <div className="lg:col-span-5 space-y-6 text-center lg:text-left">
              <h2 className="da-poster text-4xl sm:text-6xl lg:text-7xl uppercase leading-[0.95] text-[#ece5d5]">
                <SplitWords text="Summon" delay={80} step={80} />
              </h2>
              <p
                data-reveal="fade"
                style={revealDelay(160)}
                className="da-reveal da-italic text-xl text-[#d5cdbc]"
              >
                {CONTENT.contact.lead}
              </p>
              <p
                data-reveal="fade"
                style={revealDelay(220)}
                className="da-reveal da-italic text-sm text-[#a69f90] max-w-sm mx-auto lg:mx-0"
              >
                {CONTENT.quote}
              </p>
              <div className="flex flex-wrap justify-center lg:justify-start gap-6 pt-2 da-mono text-[11px] uppercase tracking-[0.2em]">
                {CONTENT.socials.map((s, index) => (
                  <a
                    key={s.id}
                    href={s.href}
                    target={s.href.startsWith('http') ? '_blank' : undefined}
                    rel={s.href.startsWith('http') ? 'noreferrer' : undefined}
                    data-reveal="fade"
                    style={revealDelay(260 + index * 70)}
                    className="da-reveal da-micro-link inline-flex items-center gap-1 text-[#ece5d5] underline underline-offset-8 decoration-[#ece5d5]/40 hover:decoration-[#ece5d5]"
                  >
                    <span>{s.label}</span>
                    <ArrowUpRight className="da-micro-arrow h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <form onSubmit={handleSubmit} noValidate aria-busy={isSending} className="space-y-6">
                <input type="text" name="_gotcha" hidden tabIndex={-1} autoComplete="off" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div data-reveal="fade" style={revealDelay(120)} className="da-reveal">
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      maxLength={100}
                      disabled={isSending}
                      aria-label="Your name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="NAME"
                      className="da-field w-full min-h-[46px] border-b border-[#ece5d5]/45 bg-transparent px-1 py-2 da-mono text-xs uppercase tracking-[0.16em] text-[#ece5d5] placeholder:text-[#8f897d] focus:border-[#ece5d5] focus:outline-none"
                    />
                  </div>
                  <div data-reveal="fade" style={revealDelay(180)} className="da-reveal">
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      disabled={isSending}
                      aria-label="Your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="EMAIL"
                      className="da-field w-full min-h-[46px] border-b border-[#ece5d5]/45 bg-transparent px-1 py-2 da-mono text-xs uppercase tracking-[0.16em] text-[#ece5d5] placeholder:text-[#8f897d] focus:border-[#ece5d5] focus:outline-none"
                    />
                  </div>
                </div>
                <div data-reveal="fade" style={revealDelay(240)} className="da-reveal">
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={3}
                    required
                    minLength={6}
                    maxLength={5000}
                    disabled={isSending}
                    aria-label="Message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="YOUR MESSAGE"
                    className="da-field w-full border-b border-[#ece5d5]/45 bg-transparent px-1 py-2 da-mono text-xs uppercase tracking-[0.16em] text-[#ece5d5] placeholder:text-[#8f897d] focus:border-[#ece5d5] focus:outline-none"
                  />
                </div>

                {error && (
                  <p role="alert" className="da-mono text-[11px] uppercase tracking-[0.16em] text-[#f2a69c]">
                    {error}
                  </p>
                )}

                {submittedName && (
                  <div
                    role="status"
                    className="flex items-center gap-2 border border-[#ece5d5]/35 bg-[#1e1e1c] px-4 py-3 text-sm text-[#ece5d5]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      Message submitted, {submittedName}. Thank you for reaching out!
                    </span>
                  </div>
                )}

                <div data-reveal="fade" style={revealDelay(320)} className="da-reveal">
                  <button
                    type="submit"
                    disabled={isSending}
                    className="da-submit disabled:cursor-not-allowed disabled:opacity-60 min-h-[46px] bg-[#ece5d5] px-8 py-3 da-mono text-[11px] font-medium uppercase tracking-[0.22em] text-[#161616] hover:bg-white cursor-pointer"
                  >
                    {isSending ? 'Dispatching…' : 'Dispatch Message'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </PosterFrame>
      </section>

      {/* Editorial barcode footer */}
      <footer className="da-grain w-full border-t border-[#ece5d5]/18 px-5 py-8 sm:px-10 lg:px-14">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div
            data-reveal="fade"
            className="da-reveal flex items-center gap-4"
          >
            <div className="relative overflow-hidden">
              <EditorialBarcode className="h-5 w-28 text-[#ece5d5]/70" />
              <span
                aria-hidden="true"
                className="da-barcode-scan pointer-events-none absolute inset-y-0 w-1/3"
              />
            </div>
            <p className="da-mono text-[10px] uppercase tracking-[0.2em] text-[#a69f90]">
              {CONTENT.copyright}
            </p>
          </div>
          <button
            type="button"
            onClick={onReturnToGarden}
            data-reveal="fade"
            style={revealDelay(120)}
            className="da-reveal da-micro-btn inline-flex min-h-[40px] items-center gap-2 border border-[#ece5d5]/35 px-4 py-2 da-mono text-[10px] uppercase tracking-[0.2em] text-[#ece5d5] hover:bg-[#ece5d5] hover:text-[#161616] transition-colors cursor-pointer"
          >
            <ArrowUp className="da-micro-arrow h-3.5 w-3.5" />
            <span>Top of Deck</span>
          </button>
        </div>
      </footer>
    </main>
  );
}
