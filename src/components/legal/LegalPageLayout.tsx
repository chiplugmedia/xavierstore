import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, FileText, ShieldCheck } from 'lucide-react';

export interface LegalSection {
  id: string;
  title: string;
  summary?: string;
  paragraphs: string[];
  bullets?: string[];
}

interface LegalPageLayoutProps {
  eyebrow: string;
  title: string;
  highlightTitle: string;
  subtitle: string;
  lastUpdated: string;
  readTime: string;
  sections: LegalSection[];
  alternateLink: {
    label: string;
    to: string;
  };
}

export const LegalPageLayout: React.FC<LegalPageLayoutProps> = ({
  eyebrow,
  title,
  highlightTitle,
  subtitle,
  lastUpdated,
  readTime,
  sections,
  alternateLink,
}) => {
  const [activeId, setActiveId] = useState<string>(sections[0]?.id || '');
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        setScrollProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: '-25% 0px -60% 0px' }
    );

    sections.forEach((sec) => {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [sections]);

  const scrollToSection = (id: string) => {
    setActiveId(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative bg-white dark:bg-[#09090B] text-[#09090B] dark:text-white transition-colors duration-300">
      {/* Top Reading Progress Indicator */}
      <div className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-transparent pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-brand-300 via-brand to-brand-300 dark:from-brand-400 dark:via-brand dark:to-brand-300 transition-all duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Motion Graphics Hero */}
      <section className="relative pt-28 sm:pt-32 pb-12 overflow-hidden border-b border-black/10 dark:border-white/10">
        {/* Masked Grid & Spotlight */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
          <div
            className="absolute inset-0 opacity-35 dark:opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(161,161,170,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(161,161,170,0.14) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
              maskImage: 'radial-gradient(circle at center, black 25%, transparent 75%)',
              WebkitMaskImage: 'radial-gradient(circle at center, black 25%, transparent 75%)',
            }}
          />
          <div className="animate-spin-orbit absolute left-1/2 top-1/2 w-[460px] h-[460px] rounded-full border border-dashed border-black/10 dark:border-white/10" />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto px-6 lg:px-0">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-black/10 dark:border-white/15 bg-[#F4F4F5] dark:bg-[#141417] px-3.5 py-1.5 mb-5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#09090B] dark:text-[#D4D4D8]">
                {eyebrow}
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-[#09090B] dark:text-white mb-4">
              {title} <span className="text-silver-shimmer">{highlightTitle}</span>
            </h1>

            <p className="text-base sm:text-lg text-[#52525B] dark:text-[#A1A1AA] leading-relaxed mb-7">
              {subtitle}
            </p>

            {/* Metadata Pills */}
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8]">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F4F4F5] dark:bg-[#141417] px-3.5 py-2">
                <Calendar className="h-3.5 w-3.5" />
                Updated {lastUpdated}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F4F4F5] dark:bg-[#141417] px-3.5 py-2">
                <Clock className="h-3.5 w-3.5" />
                {readTime}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F4F4F5] dark:bg-[#141417] px-3.5 py-2">
                <FileText className="h-3.5 w-3.5" />
                {sections.length} Sections
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="max-w-[1280px] mx-auto px-6 lg:px-0 py-14 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-10 items-start">
        {/* Sticky Table of Contents */}
        <aside className="hidden lg:block sticky top-24">
          <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F4F4F5] dark:bg-[#141417] p-5">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#52525B] dark:text-[#A1A1AA] mb-4">
              Contents
            </div>
            <nav className="space-y-1">
              {sections.map((sec, idx) => {
                const isActive = activeId === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-brand text-white dark:bg-brand dark:text-white'
                        : 'text-[#52525B] dark:text-[#A1A1AA]'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-75">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate">{sec.title}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-5 pt-4 border-t border-black/10 dark:border-white/10">
              <Link
                to={alternateLink.to}
                className="inline-flex items-center justify-between w-full text-xs font-bold text-[#09090B] dark:text-white"
              >
                <span>{alternateLink.label}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </aside>

        {/* Sections List */}
        <div className="space-y-5">
          {sections.map((sec, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            return (
              <article
                key={sec.id}
                id={sec.id}
                className="group relative scroll-mt-24 rounded-2xl border border-black/10 dark:border-white/10 bg-[#F4F4F5]/80 dark:bg-[#141417]/85 p-6 sm:p-8 transition-all duration-300 overflow-hidden"
              >
                {/* Hover Top Silver Edge */}
                <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-brand dark:via-brand to-transparent opacity-0 transition-opacity duration-300" />

                <div className="flex items-center gap-3 mb-3">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg border border-black/10 dark:border-white/15 bg-white dark:bg-[#09090B] text-[#09090B] dark:text-[#E4E4E7]">
                    {num}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#09090B] dark:text-white">
                    {sec.title}
                  </h2>
                </div>

                {sec.summary && (
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-4">
                    {sec.summary}
                  </p>
                )}

                <div className="space-y-3 text-sm sm:text-base leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                  {sec.paragraphs.map((p, pIdx) => (
                    <p key={pIdx}>{p}</p>
                  ))}
                </div>

                {sec.bullets && sec.bullets.length > 0 && (
                  <ul className="mt-4 space-y-2 border-t border-black/10 dark:border-white/10 pt-4">
                    {sec.bullets.map((b, bIdx) => (
                      <li
                        key={bIdx}
                        className="flex items-start gap-2.5 text-sm text-[#52525B] dark:text-[#D4D4D8]"
                      >
                        <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand dark:bg-brand shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}

          {/* Bottom Support Banner */}
          <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F4F4F5] dark:bg-[#141417] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-brand text-white dark:bg-brand dark:text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#09090B] dark:text-white">
                  Questions about our legal policies?
                </h3>
                <p className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                  Reach out to our compliance and support team anytime for clarification.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Link
                to={alternateLink.to}
                className="flex-1 sm:flex-initial text-center px-4 py-2.5 rounded-xl border border-black/15 dark:border-white/15 text-xs font-semibold text-[#09090B] dark:text-[#E4E4E7] transition-colors"
              >
                {alternateLink.label}
              </Link>
              <a
                href="mailto:support@xavierstoree.com"
                className="flex-1 sm:flex-initial text-center px-5 py-2.5 rounded-xl bg-brand text-white dark:bg-brand dark:text-white text-xs font-bold transition-colors"
              >
                Email Support
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LegalPageLayout;
