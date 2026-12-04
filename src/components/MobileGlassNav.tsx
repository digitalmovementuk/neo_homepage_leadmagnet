import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BriefcaseBusiness, House, Layers, MessageCircle } from "lucide-react";
import { useLang } from "../lib/i18n";

const sections = [
  { id: "top", de: "Start", en: "Home", icon: House },
  { id: "services", de: "Leistungen", en: "Services", icon: Layers },
  { id: "cases", de: "Projekte", en: "Projects", icon: BriefcaseBusiness },
] as const;

const spring = { type: "spring", stiffness: 360, damping: 23, mass: 0.65 } as const;
const textEntry = "input:not([type=checkbox], [type=radio], [type=hidden]), textarea, select, [contenteditable=true]";

export function MobileGlassNav() {
  const { lang } = useLang();
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState("top");
  const [pressed, setPressed] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const contactActive = active === "hero-form";
  const lensTarget = reduceMotion ? active : pressed ?? active;
  const activeIndex = Math.max(0, sections.findIndex(({ id }) => id === lensTarget));

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 767px)");
    const targets = ["contact", "cases", "services", "hero-form"]
      .map(id => document.getElementById(id))
      .filter(node => node !== null);
    let scrollTimer: number;
    let focusFrame = 0;

    const syncSection = () => {
      if (!mobile.matches) return;
      const current = targets.find(node => node.getBoundingClientRect().top <= 145);
      setActive(current?.id === "contact" ? "hero-form" : current?.id ?? "top");
    };
    const onScroll = () => {
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(syncSection, 125);
    };
    const syncFocus = () => {
      window.cancelAnimationFrame(focusFrame);
      focusFrame = window.requestAnimationFrame(() => {
        setEditing(Boolean(document.activeElement?.matches(textEntry)));
      });
    };

    syncSection();
    window.addEventListener("scroll", onScroll, { passive: true });
    mobile.addEventListener("change", syncSection);
    document.addEventListener("focusin", syncFocus);
    document.addEventListener("focusout", syncFocus);
    return () => {
      window.clearTimeout(scrollTimer);
      window.cancelAnimationFrame(focusFrame);
      window.removeEventListener("scroll", onScroll);
      mobile.removeEventListener("change", syncSection);
      document.removeEventListener("focusin", syncFocus);
      document.removeEventListener("focusout", syncFocus);
    };
  }, []);

  const moving = !reduceMotion && pressed !== null;

  return (
    <nav className="neo-dock" aria-label={lang === "en" ? "Homepage shortcuts" : "Schnellnavigation"} hidden={editing}>
      <div className="neo-dock-tabs">
        <div className="neo-dock-track">
          <motion.span
            aria-hidden="true"
            className="neo-dock-lens"
            initial={false}
            animate={{
              x: `${100 * activeIndex}%`,
              opacity: contactActive && !moving ? 0 : 1,
              scaleX: moving ? 1.12 : 1,
              scaleY: moving ? 1.06 : 1,
            }}
            transition={reduceMotion ? { duration: 0 } : spring}
          />
          {sections.map(({ id, icon: Icon, ...label }) => (
            <motion.a
              key={id}
              href={`#${id}`}
              data-scroll-offset="0"
              className="neo-dock-link"
              aria-current={active === id ? "location" : undefined}
              onClick={() => setActive(id)}
              onTapStart={() => setPressed(id)}
              onTap={() => setPressed(null)}
              onTapCancel={() => setPressed(null)}
              whileTap={reduceMotion ? undefined : { scale: 0.9 }}
              transition={spring}
            >
              <Icon aria-hidden="true" size={20} strokeWidth={2} />
              {label[lang]}
            </motion.a>
          ))}
        </div>
      </div>
      <motion.a
        className="neo-dock-link neo-dock-contact"
        href="#hero-form"
        data-scroll-offset="0"
        aria-current={contactActive ? "location" : undefined}
        onClick={() => setActive("hero-form")}
        whileTap={reduceMotion ? undefined : { scale: 0.88 }}
        transition={spring}
      >
        <MessageCircle aria-hidden="true" size={22} strokeWidth={2} />
        {lang === "en" ? "Contact" : "Kontakt"}
      </motion.a>
    </nav>
  );
}
