"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";

export type Language = "es" | "en";

const prefix = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const asset = (clip: string, suffix: string) => prefix + "/media/" + clip + suffix;
const desktopMotion = "(min-width: 821px) and (prefers-reduced-motion: no-preference)";

const shots = [
  { name: "Rabanito", clip: "rabanito-haunted-paws", portrait: true, url: "https://youtube.com/shorts/5mQlMNnqYCE", es: "Formato corto · Diseño sonoro", en: "Short-form · Sound design" },
  { name: "Sara Guzo", clip: "strike-long-edit", portrait: false, url: "https://www.youtube.com/watch?v=cQZ17KRDWQ0&t=82s", es: "Formato largo · Narrativa", en: "Long-form · Storytelling" },
  { name: "Poke Elle", clip: "poke-elle-edit", portrait: true, url: "https://www.youtube.com/watch?v=AtEpxkVEJYA", es: "Formato corto · Motion", en: "Short-form · Motion" },
];

export function KineticLine({ text }: { text: string }) {
  const words = text.split(" ");
  let position = 0;
  return words.map((word, wordIndex) => (
    <span className="kinetic-word" key={wordIndex}>
      {Array.from(word).map((letter, index) => (
        <span className="kinetic-letter" key={index} style={{ "--letter": position++ } as React.CSSProperties}>{letter}</span>
      ))}
      {wordIndex < words.length - 1 && "\u00a0"}
    </span>
  ));
}

export function LanguageEntrance({ onSelect }: { onSelect: (language: Language) => void }) {
  return (
    <main className="language-gate">
      <div className="language-layout">
        <div className="language-copy">
          <p className="language-role" lang="en">Video editor · Motion design</p>
          <h1 aria-label="Strike Editor"><span aria-hidden="true"><KineticLine text="STRIKE." /></span></h1>
          <h2>Elige tu idioma</h2>
          <p className="language-prompt" lang="en">Choose your language</p>
          <div className="language-options">
            <button type="button" lang="es" onClick={() => onSelect("es")}><span>Español</span><ArrowRight aria-hidden="true" size={22} /></button>
            <button type="button" lang="en" onClick={() => onSelect("en")}><span>English</span><ArrowRight aria-hidden="true" size={22} /></button>
          </div>
          <noscript><p>Activa JavaScript para entrar. <span lang="en">Enable JavaScript to enter.</span></p></noscript>
        </div>
        <div className="language-visual" aria-hidden="true">
          {[shots[0], shots[2], shots[1]].map((shot, index) => (
            <div className={"language-frame frame-" + index} key={shot.clip}>
              <img src={asset(shot.clip, "-poster.webp")} alt="" fetchPriority={index === 1 ? "high" : "auto"} />
            </div>
          ))}
          <div className="language-track"><span /></div>
        </div>
      </div>
    </main>
  );
}

export function WorkReel({ language }: { language: Language }) {
  const sequence = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [canAnimate, setCanAnimate] = useState(false);
  const current = shots[active];
  const spanish = language === "es";

  useEffect(() => {
    const region = sequence.current;
    const panel = stage.current;
    if (!region || !panel) return;
    const desktop = window.matchMedia(desktopMotion);
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let frame = 0;

    const draw = () => {
      frame = 0;
      if (!desktop.matches) {
        region.style.removeProperty("--scroll-frame");
        return;
      }
      const rect = region.getBoundingClientRect();
      const distance = region.offsetHeight - panel.offsetHeight;
      if (distance <= 0) return;
      const top = parseFloat(window.getComputedStyle(panel).top);
      const progress = Math.max(0, Math.min(1, (top - rect.top) / distance));
      region.style.setProperty("--scroll-frame", String(progress));
      setActive(Math.min(shots.length - 1, Math.floor(progress * shots.length)));
    };

    const queue = () => { if (!frame) frame = window.requestAnimationFrame(draw); };
    const updateMotion = () => {
      setCanAnimate(motion.matches);
      queue();
    };
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: .22 });
    observer.observe(panel);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    desktop.addEventListener("change", queue);
    motion.addEventListener("change", updateMotion);
    updateMotion();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      desktop.removeEventListener("change", queue);
      motion.removeEventListener("change", updateMotion);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  function select(index: number) {
    const region = sequence.current;
    const panel = stage.current;
    setActive(index);
    if (!region || !panel || !window.matchMedia(desktopMotion).matches) return;
    const top = parseFloat(window.getComputedStyle(panel).top);
    const distance = region.offsetHeight - panel.offsetHeight;
    const chapter = (index + .5) / shots.length;
    window.scrollTo({ top: window.scrollY + region.getBoundingClientRect().top - top + distance * chapter, behavior: "instant" });
  }

  const still = asset(current.clip, "-poster.webp");

  return (
    <section ref={sequence} className="work-reel" aria-labelledby="reel-title" style={{ "--selected-frame": (active + 1) / shots.length } as React.CSSProperties}>
      <div className="work-reel-stage" ref={stage}>
        <div className="reel-topline">
          <h3 id="reel-title">{spanish ? "Reel interactivo" : "Interactive reel"}</h3>
          <p className="reel-scroll-hint">{spanish ? "Haz scroll para cambiar de escena" : "Scroll to change the shot"}</p>
          {canAnimate && (
            <button
              type="button"
              className="reel-motion-toggle"
              aria-label={playing ? (spanish ? "Pausar animación" : "Pause motion") : (spanish ? "Reproducir animación" : "Play motion")}
              onClick={() => setPlaying(!playing)}
            >
              {playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
            </button>
          )}
        </div>
        <div className="reel-viewport">
          <div className="reel-ambient" style={{ backgroundImage: "url(" + still + ")" }} aria-hidden="true" />
          <div className="reel-deck" aria-hidden="true">
            {shots.map((shot, index) => (
              <img className="reel-side" key={shot.clip} src={asset(shot.clip, "-poster.webp")} alt="" loading="lazy" data-offset={index - active} />
            ))}
          </div>
          <div className={"reel-picture" + (current.portrait ? " reel-portrait" : "")} key={current.clip}>
            <img src={still} alt="" loading="lazy" />
            {canAnimate && visible && playing && (
              <video src={asset(current.clip, "-motion.mp4")} poster={still} muted autoPlay loop playsInline aria-hidden="true" />
            )}
          </div>
          <div className="reel-caption">
            <div><strong>{current.name}</strong><span>{current[language]}</span></div>
            <a href={current.url} target="_blank" rel="noreferrer" aria-label={(spanish ? "Ver video de " : "Watch video by ") + current.name}>
              <ArrowUpRight size={20} aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="reel-progress" aria-hidden="true"><span /></div>
        <div className="reel-options" role="group" aria-label={spanish ? "Elegir proyecto del reel" : "Select a reel project"}>
          {shots.map((shot, index) => (
            <button type="button" key={shot.clip} onClick={() => select(index)} aria-pressed={active === index}>
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span> {shot.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
