import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Pause, Play, Sparkles } from "lucide-react";
import { useT, useLang } from "../lib/i18n";
import { useSeoModal } from "../lib/seoModal";
import { KUNUNU_REVIEWS_URL, PROVENEXPERT_PROFILE_URL } from "../content/platforms";
import { PlatformBadges } from "./PlatformBadges";
import { HeroForm } from "./HeroForm";

const AUTOPLAY_MS = 8000;

type HeroSlide = {
  key: string;
  eyebrow: string;
  headlineTop: string;
  headlineBottom: string;
  sub: string;
  video: string;
};

/**
 * Hero — auto-advancing full-bleed carousel (mirrors ServicesCarousel).
 * Three slides crossfade through hero copy variants; each slide is a
 * full-viewport-width scene with its own brand video, gradient masks,
 * and the CTA cluster pinned bottom-right (desktop) or below the headline
 * (mobile). Auto-advances every 8 s; hover pauses; arrow keys navigate.
 */
export function Hero() {
  const t = useT();
  const { lang } = useLang();
  const { openSeo } = useSeoModal();
  const seoLabel =
    lang === "en"
      ? "Start free potential analysis"
      : "Kostenlose Potenzialanalyse starten";

  // Three slides — one per headline service. Slide 1 is the brand hero;
  // slides 2 and 3 spotlight specific services using copy from t.services.
  const seo = t.services.items.find((it) => it.key === "seo");
  const websites = t.services.items.find((it) => it.key === "websites");
  const isEN = lang === "en";
  const kununuScore = isEN ? "5.0" : "5,0";

  const slides: HeroSlide[] = [
    {
      key: "hero",
      eyebrow: t.hero.eyebrow,
      headlineTop: t.hero.headlineTop,
      headlineBottom: t.hero.headlineBottom,
      sub: t.hero.sub,
      video: "video/hero.mp4#t=1.2",
    },
    {
      key: "search",
      eyebrow: isEN ? "Google Search & AI Search Optimization" : "Google Search & KI-Suche Optimierung",
      headlineTop: seo?.promise ?? (isEN ? "Google page one in 90 days." : "Google Seite 1 in 90 Tagen."),
      headlineBottom: isEN
        ? "Search Engine Optimisation + AI Search Optimisation."
        : "Suchmaschinenoptimierung + KI-Suchoptimierung.",
      sub: seo?.detail ?? t.hero.sub,
      video: "video/seo-logo.mp4",
    },
    {
      key: "websites",
      eyebrow: isEN ? "Website Development" : "Website-Entwicklung",
      headlineTop: isEN
        ? "Conversion-optimised\nwebsites that rank."
        : "Conversion-optimierte\nWebsites, die ranken.",
      headlineBottom: isEN ? "From day one." : "Vom ersten Tag an.",
      sub: websites?.detail ?? t.hero.sub,
      video: "video/website-logo.mp4",
    },
  ];

  const trackRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLElement | null)[]>([]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const sectionRef = useRef<HTMLElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const badgesRef = useRef<HTMLDivElement>(null);

  // "Gesehen auf" / "As seen on" band sits above the dots; the slide copy keeps its distance via --hb (badge block height).
  useEffect(() => {
    const el = badgesRef.current;
    const sec = shellRef.current;
    if (!el || !sec || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => sec.style.setProperty("--hb", `${Math.ceil(el.offsetHeight)}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);

  const goTo = useCallback((idx: number) => {
    const track = trackRef.current;
    const slide = slideRefs.current[idx];
    if (!track || !slide) return;
    track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior: "smooth" });
  }, []);

  const next = useCallback(() => {
    setActiveIdx((i) => {
      const ni = (i + 1) % slides.length;
      goTo(ni);
      return ni;
    });
  }, [goTo, slides.length]);

  const prev = useCallback(() => {
    setActiveIdx((i) => {
      const ni = (i - 1 + slides.length) % slides.length;
      goTo(ni);
      return ni;
    });
  }, [goTo, slides.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const obs = new IntersectionObserver(
      (entries) => {
        let best: IntersectionObserverEntry | null = null;
        for (const e of entries) {
          if (e.isIntersecting && (!best || e.intersectionRatio > best.intersectionRatio)) {
            best = e;
          }
        }
        if (best) {
          const idx = slideRefs.current.findIndex((el) => el === best!.target);
          if (idx !== -1) setActiveIdx(idx);
        }
      },
      { root: track, threshold: [0.4, 0.6, 0.8] },
    );
    slideRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (paused || hovering) return;
    const track = trackRef.current;
    if (!track) return;
    let visible = true;
    const sectionObs = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.35 },
    );
    sectionObs.observe(track);
    const tick = () => {
      if (!visible || document.hidden) return;
      next();
    };
    const id = window.setInterval(tick, AUTOPLAY_MS);
    return () => {
      window.clearInterval(id);
      sectionObs.disconnect();
    };
  }, [paused, hovering, next]);

  const togglePlay = () => {
    setPaused((p) => {
      const v = videoRefs.current[activeIdx];
      if (!v) return !p;
      if (p) {
        v.play().catch(() => {});
      } else {
        v.pause();
      }
      return !p;
    });
  };

  return (
    // Hero-Hülle 26.11.2026: trägt --hb (Höhe der „Gesehen auf"-Leiste), damit Hero-Text und Erstgespräch-Formular denselben Abstand nutzen.
    <div ref={shellRef} className="hero-shell relative [--hb:134px] sm:[--hb:163px] md:[--hb:134px]">
    <section
      ref={sectionRef}
      id="top"
      data-surface="dark"
      className="surface-dark relative isolate h-[max(100svh,700px)] min-h-[100svh] w-screen overflow-hidden md:h-[100svh]"
      aria-roledescription="carousel"
      aria-label={lang === "en" ? "Hero carousel" : "Hero-Karussell"}
    >
      <div
        ref={trackRef}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        className="flex h-full w-full overflow-x-auto overflow-y-hidden"
        style={{ scrollSnapType: "x mandatory", scrollbarWidth: "none" }}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            next();
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            prev();
          }
        }}
      >
        {slides.map((slide, i) => (
          <HeroSlideView
            key={slide.key}
            slide={slide}
            index={i}
            isActive={i === activeIdx}
            seoLabel={seoLabel}
            onOpenSeo={openSeo}
            slideRef={(el) => {
              slideRefs.current[i] = el;
            }}
            videoRef={(el) => {
              videoRefs.current[i] = el;
            }}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={togglePlay}
        aria-label={paused ? t.hero.playLabel : t.hero.pauseLabel}
        className="nh-pause absolute right-5 top-[max(16vh,140px)] z-20 grid h-9 w-9 place-items-center rounded-full border border-white/18 bg-black/24 text-white backdrop-blur-md transition hover:bg-black/36 sm:right-8 sm:h-10 sm:w-10 lg:right-10"
      >
        {paused ? <Play size={13} fill="white" /> : <Pause size={12} fill="white" />}
      </button>

      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center sm:bottom-6">
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 rounded-full bg-white/10 px-4 py-3 backdrop-blur-md sm:px-6 sm:py-4">
          {slides.map((s, i) => (
            <button
              key={s.key}
              type="button"
              onClick={() => goTo(i)}
              aria-label={lang === "en" ? `Go to slide ${i + 1}` : `Zu Slide ${i + 1}`}
              className={`h-2.5 rounded-full transition-all sm:h-3 ${
                activeIdx === i ? "w-9 bg-white/90 sm:w-12" : "w-2.5 bg-white/40 hover:bg-white/60 sm:w-3"
              }`}
            />
          ))}
        </div>
      </div>

      <div
        ref={badgesRef}
        className="pointer-events-none absolute inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 sm:bottom-[84px]"
      >
        <div className="relative mx-auto flex w-full max-w-[1512px] items-center gap-3 px-5 sm:px-8 lg:block lg:px-12 2xl:px-0">
          <div className="pointer-events-auto flex w-[108px] shrink-0 flex-col items-center gap-1 min-[380px]:w-[120px] sm:w-[140px] lg:absolute lg:bottom-full lg:left-[382px] lg:mb-5 lg:w-auto lg:flex-row lg:gap-2 xl:gap-3">
            <a
              href={PROVENEXPERT_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={isEN
                ? "ProvenExpert: 5 out of 5 stars and 100% recommended"
                : "ProvenExpert: 5 von 5 Sternen und 100 % Empfehlungen"}
              className="block w-full rounded-lg bg-black/55 pb-0.5 text-center shadow-lg outline-offset-4 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white lg:w-[94px] xl:w-[156px]"
            >
              <span className="relative block" aria-hidden="true">
                <img
                  src={`${import.meta.env.BASE_URL}logos/platforms/provenexpert-seal-${isEN ? "en" : "de"}.png`}
                  alt=""
                  width={300}
                  height={218}
                  className="block h-auto w-full"
                />
                <span className="absolute inset-x-[12%] top-[72%] flex h-[17%] items-center justify-center whitespace-nowrap bg-[#0db1cd] text-[8px] font-extrabold leading-none text-[#061c24] sm:text-[10px] lg:text-[7px] xl:text-[11px]">
                  {isEN ? "100% RECOMMENDED" : "100 % EMPFOHLEN"}
                </span>
              </span>
              <span aria-hidden="true" className="block text-[16px] leading-5 tracking-[0.12em] text-[#f2d784] xl:text-[20px] xl:leading-6">★★★★★</span>
            </a>
            <a
              href={KUNUNU_REVIEWS_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={isEN
                ? `kununu: ${kununuScore} out of 5 stars for NEO THE AGENCY`
                : `kununu: ${kununuScore} von 5 Sternen für NEO THE AGENCY`}
              className="grid min-h-11 w-full max-w-[110px] grid-cols-[auto_1fr] items-center gap-1 rounded-xl border border-[#ffde73] bg-[#ffc326] bg-[linear-gradient(54deg,#ffc326_25%,#ffd969_25%,#ffd969_49%,#ffc326_49%,#ffc326_73%,#ffd969_73%)] px-1.5 py-1 text-center text-[#10295e] shadow-lg outline-offset-4 transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white lg:w-[78px] lg:grid-cols-1 lg:justify-items-center lg:gap-1.5 lg:py-2 xl:w-[110px] xl:py-2.5"
            >
              <span className="grid h-8 w-8 place-items-center rounded-[5px] bg-[#10295e] lg:h-9 lg:w-9 xl:h-10 xl:w-10">
                <img
                  src={`${import.meta.env.BASE_URL}logos/platforms/kununu-mark.svg`}
                  alt=""
                  width={20}
                  height={26}
                  className="h-6 w-auto lg:h-7 xl:h-8"
                />
              </span>
              <span className="grid justify-items-center gap-0.5" aria-hidden="true">
                <span className="text-[18px] font-extrabold leading-none xl:text-[22px]">{kununuScore}</span>
                <span className="whitespace-nowrap text-[12px] leading-none xl:text-[14px]">★★★★★</span>
              </span>
            </a>
          </div>
          <PlatformBadges className="pointer-events-auto flex-1" />
        </div>
      </div>
    </section>
      {/* Erstgespräch-Formular: ab 1024 px rechts im Hero, darunter als dunkles Band direkt unter dem Hero. */}
      <div className="form-band">
        <div className="form-slot">
          <div className="nhf-wrap mx-auto w-full max-w-[1512px] px-5 sm:px-8 lg:px-12 2xl:px-0">
            <HeroForm />
          </div>
        </div>
      </div>
    </div>
  );
}

const HeroSlideView = ({
  slide,
  index,
  isActive,
  seoLabel,
  onOpenSeo,
  slideRef,
  videoRef,
}: {
  slide: HeroSlide;
  index: number;
  isActive: boolean;
  seoLabel: string;
  onOpenSeo: () => void;
  slideRef: (el: HTMLElement | null) => void;
  videoRef: (el: HTMLVideoElement | null) => void;
}) => {
  // Nur die erste Folie trägt die Seitenüberschrift (eine H1 pro Seite); die anderen sind gleich gestaltete Absätze.
  // SEO 26.11.2026: auf Folie 1 umschließt das H1 Eyebrow + Überschrift (Fokus-Suchbegriff im H1).
  const HeadWrap = index === 0 ? "h1" : "div";
  return (
    <article
      ref={slideRef}
      className="relative h-full w-screen flex-shrink-0"
      style={{ scrollSnapAlign: "start", scrollSnapStop: "always" }}
      aria-roledescription="slide"
      aria-label={`${index + 1}: ${slide.headlineTop}`}
    >
      <SlideVideo file={slide.video} videoRef={videoRef} priority={index === 0} />

      <div aria-hidden className="absolute inset-0 -z-0 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-44"
          style={{
            background:
              "linear-gradient(180deg, rgba(0,0,0,0.58) 0%, rgba(0,0,0,0.20) 58%, rgba(0,0,0,0) 100%)",
          }}
        />
        {/* Mobile: stronger, taller bottom scrim so the headline never floats over the rider. Desktop reverts to the lighter scrim. */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[78%] md:h-[62%]"
          style={{
            background:
              "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(5,4,10,0.62) 38%, rgba(5,4,10,0.92) 70%, rgba(5,4,10,0.97) 100%)",
          }}
        />
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10">
        <div className="mx-auto w-full max-w-[1512px] px-5 pb-[calc(var(--hb)+80px+env(safe-area-inset-bottom))] sm:px-8 sm:pb-[calc(var(--hb)+108px)] lg:px-12 lg:pb-[calc(var(--hb)+112px)] 2xl:px-0">
          <div className="grid items-end gap-5 md:max-w-[680px] lg:max-w-[min(680px,calc(100%-460px))]">
            <div className="flex w-full flex-col items-center text-center md:items-start md:text-left">
              <HeadWrap className="flex w-full flex-col items-center md:items-start">
              <motion.span
                key={`eyebrow-${slide.key}`}
                initial={false}
                animate={{ opacity: isActive ? 1 : 0.4, y: 0 }}
                transition={{ duration: 0.5, delay: isActive ? 0.15 : 0 }}
                className="block text-[10.5px] font-bold uppercase tracking-[0.26em] text-white sm:text-[12px]"
              >
                {slide.eyebrow}
              </motion.span>{" "}

              <motion.span
                key={`title-${slide.key}`}
                initial={false}
                animate={{ opacity: isActive ? 1 : 0.4, y: 0 }}
                transition={{ duration: 0.6, delay: isActive ? 0.25 : 0, ease: [0.22, 1, 0.36, 1] }}
                className="mt-3 block max-w-[340px] text-white sm:mt-4 md:mt-5 md:max-w-[680px]"
              >
                <span
                  className="nh-top balance block"
                  style={{
                    fontSize: "clamp(28px, 4.6vw, 72px)",
                    lineHeight: "1.04",
                    letterSpacing: "-0.035em",
                    fontWeight: 700,
                    whiteSpace: "pre-line",
                  }}
                >
                  {slide.headlineTop}
                </span>{" "}
                <span
                  className="mx-auto mt-2 block max-w-[31ch] text-white/86 sm:mt-4 md:mx-0"
                  style={{
                    fontSize: "clamp(14px, 1.55vw, 24px)",
                    lineHeight: 1.25,
                    letterSpacing: "-0.01em",
                    fontWeight: 400,
                  }}
                >
                  {slide.headlineBottom}
                </span>
              </motion.span>
              </HeadWrap>

              <motion.p
                key={`sub-${slide.key}`}
                initial={false}
                animate={{ opacity: isActive ? 1 : 0.3, y: 0 }}
                transition={{ duration: 0.6, delay: isActive ? 0.4 : 0 }}
                className="nh-sub mt-3 max-w-[38ch] text-[13.5px] leading-snug text-white/72 sm:mt-5 sm:text-[15px] sm:leading-relaxed sm:text-white/68 lg:max-w-[54ch] lg:text-[16px]"
              >
                {slide.sub}
              </motion.p>

              <motion.div
                initial={false}
                animate={{ opacity: isActive ? 1 : 0.3, y: 0 }}
                transition={{ duration: 0.6, delay: isActive ? 0.5 : 0 }}
              >
                <CoFounders />
              </motion.div>

              <motion.div
                initial={false}
                animate={{ opacity: isActive ? 1 : 0.3, y: 0 }}
                transition={{ duration: 0.6, delay: isActive ? 0.55 : 0 }}
                className="mt-5 flex w-full flex-col items-center gap-2.5 md:hidden"
              >
                <button
                  type="button"
                  onClick={onOpenSeo}
                  className="inline-flex min-h-11 max-w-full items-center justify-center gap-1.5 rounded-full bg-brand-button px-5 py-2.5 text-center text-[14px] font-semibold text-white shadow-[0_8px_24px_rgba(217,18,127,0.30)] transition hover:brightness-[0.92]"
                >
                  <Sparkles size={14} strokeWidth={2.4} />
                  {seoLabel}
                </button>
              </motion.div>

              <motion.div
                initial={false}
                animate={{ opacity: isActive ? 1 : 0.3, y: 0 }}
                transition={{ duration: 0.6, delay: isActive ? 0.55 : 0 }}
                className="nhf-cta mt-5 hidden md:inline-flex lg:mt-6"
              >
                <button
                  type="button"
                  onClick={onOpenSeo}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-brand-button px-5 py-2.5 text-[14px] font-semibold text-white transition hover:-translate-y-0.5 hover:brightness-[0.92]"
                >
                  <Sparkles size={14} strokeWidth={2.4} />
                  {seoLabel}
                </button>
              </motion.div>
            </div>

          </div>
        </div>
      </div>
    </article>
  );
};

/** Co-Founders — two small overlapping real portraits with a thin brand-gradient ring. */
const FOUNDERS = [
  { src: "brand/founders/johannes-kaluc-120.webp", name: "Johannes Kaluc" },
  { src: "brand/founders/raoul-mueller-120.webp", name: "Raoul Müller" },
];

function CoFounders() {
  return (
    <div className="mt-3 flex items-center gap-2.5 sm:mt-5">
      <div className="flex -space-x-2.5">
        {FOUNDERS.map((f, i) => (
          <span
            key={f.name}
            className="relative block h-8 w-8 rounded-full bg-brand-gradient p-[1.5px] shadow-[0_4px_14px_rgba(0,0,0,0.35)] sm:h-9 sm:w-9"
            style={{ zIndex: FOUNDERS.length - i }}
          >
            <img
              src={`${import.meta.env.BASE_URL}${f.src}`}
              alt={f.name}
              width={36}
              height={36}
              loading="eager"
              decoding="async"
              className="h-full w-full rounded-full border border-black/60 object-cover"
            />
          </span>
        ))}
      </div>
      <p className="text-left leading-tight">
        <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60 sm:text-[10.5px]">
          Co-Founders
        </span>
        <span className="block text-[12.5px] font-medium text-white/85 sm:text-[13px]">
          Johannes Kaluc &amp; Raoul Müller
        </span>
      </p>
    </div>
  );
}

function SlideVideo({
  file,
  videoRef,
  priority,
}: {
  file: string;
  videoRef: (el: HTMLVideoElement | null) => void;
  priority: boolean;
}) {
  const localRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = localRef.current;
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute("muted", "");

    const tryPlay = () => v.play().catch(() => {});

    if (priority) tryPlay();

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              if (entry.isIntersecting) tryPlay();
              else v.pause();
            },
            { threshold: 0.4 },
          )
        : null;
    io?.observe(v);

    const onFirstGesture = () => {
      tryPlay();
      document.removeEventListener("touchstart", onFirstGesture);
      document.removeEventListener("pointerdown", onFirstGesture);
    };
    document.addEventListener("touchstart", onFirstGesture, { once: true, passive: true });
    document.addEventListener("pointerdown", onFirstGesture, { once: true, passive: true });

    return () => {
      io?.disconnect();
      document.removeEventListener("touchstart", onFirstGesture);
      document.removeEventListener("pointerdown", onFirstGesture);
    };
  }, [priority]);

  return (
    <video
      ref={(el) => {
        localRef.current = el;
        videoRef(el);
      }}
      autoPlay
      loop
      muted
      playsInline
      preload={priority ? "auto" : "metadata"}
      // @ts-expect-error fetchpriority is missing from React types
      fetchpriority={priority ? "high" : "low"}
      poster={`${import.meta.env.BASE_URL}brand/hero-poster.webp`}
      className="absolute inset-0 -z-10 h-full w-full bg-black object-cover"
      // CSS background mirrors the poster so the layer behind the <video> is
      // never a black box while iOS Safari decodes the first frame on slow
      // networks. Browsers reuse the preloaded WebP from the document <head>.
      style={{
        backgroundImage: priority
          ? `image-set(url('${import.meta.env.BASE_URL}brand/hero-poster.webp') type('image/webp'))`
          : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
      src={`${import.meta.env.BASE_URL}${file}`}
      aria-hidden
      {...({ "webkit-playsinline": "true", "x5-playsinline": "true" } as Record<string, string>)}
    />
  );
}
