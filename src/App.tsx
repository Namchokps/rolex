import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PART_COUNT, WATCH_PARTS } from './data/parts';
import { WatchScene } from './watch/WatchScene';
import { watchAudio } from './utils/audio';

gsap.registerPlugin(ScrollTrigger);

const HERO_END = 0.085;
const FINALE_START = 0.885;
const PART_SPAN = (FINALE_START - HERO_END) / PART_COUNT;

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<WatchScene | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [phase, setPhase] = useState<'hero' | 'part' | 'finale'>('hero');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [clickFlash, setClickFlash] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    sceneRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      watchAudio.setEnabled(next);
      return next;
    });
  }, []);

  const handleToggleMotion = useCallback(() => {
    setReducedMotion((prev) => !prev);
  }, []);

  const scrollToProgress = useCallback(
    (target: number) => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, Math.min(maxScroll, target * maxScroll));
      if (lenisRef.current) {
        lenisRef.current.scrollTo(y, { duration: reducedMotion ? 0.35 : 1.35 });
      } else {
        window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [reducedMotion]
  );

  const jumpToPart = useCallback(
    (index: number) => {
      const p = HERO_END + (index + 0.42) * PART_SPAN;
      scrollToProgress(p);
    },
    [scrollToProgress]
  );

  useEffect(() => {
    const container = mountRef.current;
    const track = trackRef.current;
    if (!container || !track) return;

    const watchScene = new WatchScene(
      container,
      {
        onActivePartChange: (idx, nextPhase) => {
          setActiveIndex(idx);
          setPhase(nextPhase);
        },
        onReassembleClick: () => {
          watchAudio.playReassemblyClick();
          setClickFlash(true);
          window.setTimeout(() => setClickFlash(false), 760);
        },
      },
      reducedMotion
    );
    sceneRef.current = watchScene;

    let lenis: Lenis | null = null;
    const onRaf = (time: number) => {
      lenis?.raf(time * 1000);
    };

    if (!reducedMotion) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.4,
      });
      lenisRef.current = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(onRaf);
      gsap.ticker.lagSmoothing(0);
    }

    const trigger = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        watchScene.setScrollProgress(self.progress);
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${self.progress.toFixed(4)})`;
        }
      },
    });

    return () => {
      trigger.kill();
      if (lenis) {
        gsap.ticker.remove(onRaf);
        lenis.destroy();
        lenisRef.current = null;
      }
      watchScene.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentPart = activeIndex !== null ? WATCH_PARTS[activeIndex] : null;

  return (
    <>
      <div className="festive-lights" aria-hidden="true" />
      <div ref={mountRef} className="canvas-stage" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />

      {/* Topbar */}
      <header className="topbar">
        <a
          href="#top"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            scrollToProgress(0);
          }}
        >
          <span className="brand-mark">OASIS</span>
          <span className="brand-pill">🎄 XMAS EDITION</span>
        </a>

        <div className="topbar-controls">
          <button
            type="button"
            className={`icon-btn ${soundOn ? 'active' : ''}`}
            onClick={handleToggleSound}
            aria-pressed={soundOn}
            title="เปิดหรือปิดเสียงคลิกตอนประกอบกลับ"
          >
            {soundOn ? '🔊 เสียงเปิด' : '🔇 เสียงปิด'}
          </button>
          <button
            type="button"
            className={`icon-btn ${reducedMotion ? 'active' : ''}`}
            onClick={handleToggleMotion}
            aria-pressed={reducedMotion}
            title="ลดเอฟเฟกต์การเคลื่อนไหว"
          >
            {reducedMotion ? '🐢 โหมดนิ่ง' : '✨ จัดเต็ม'}
          </button>
        </div>
      </header>

      {/* Hero Overlay */}
      <section className={`hero-overlay ${phase === 'hero' ? '' : 'hidden'}`} aria-label="Hero">
        <div>
          <p className="hero-badge">Merry Christmas 🎄 · ของขวัญสุดเฟี้ยวปีนี้</p>
          <h1 className="hero-title">
            ผ่าดูข้างใน <span>OASIS</span>
          </h1>
        </div>

        <div className="hero-bottom">
          <p className="hero-tagline">นาฬิกากลไกตัวตึง 10 ชิ้นส่วน · เลื่อนลงแล้วมันจะแตกออกให้ส่อง</p>
          <div className="scroll-cue">
            <span>ไถจอลงเลย</span>
            <span className="scroll-line" />
          </div>
        </div>
      </section>

      {/* Part Macro Cards */}
      {WATCH_PARTS.map((part, idx) => {
        const isVisible = phase === 'part' && activeIndex === idx;
        return (
          <article
            key={part.id}
            className={`part-panel ${part.align} ${isVisible ? 'visible' : ''}`}
            aria-hidden={!isVisible}
          >
            <div className="part-meta">
              <span className="part-numeral">{part.numeral}</span>
              <span className="part-category">{part.category}</span>
            </div>
            <h2 className="part-name">{part.name}</h2>
            <p className="part-desc">{part.description}</p>
            <div className="part-spec">
              <span className="part-spec-label">{part.specLabel}</span>
              <span className="part-spec-value">{part.specValue}</span>
            </div>
          </article>
        );
      })}

      {/* Reassembly Click Flash Badge */}
      <div className={`click-badge ${clickFlash ? 'flash' : ''}`} aria-hidden="true">
        ✨ กริ๊ก! ประกอบเสร็จ
      </div>

      {/* Finale Reassembly Overlay */}
      <section
        className={`finale-overlay ${phase === 'finale' ? 'visible' : ''}`}
        aria-label="ประกอบกลับเรียบร้อย"
      >
        <p className="finale-kicker">🎁 Merry Christmas & Happy New Year</p>
        <h2 className="finale-title">OASIS ประกอบครบจบปิ๊ง!</h2>
        <p className="finale-sub">28,800 vph · 31 เม็ดทับทิม · สำรองพลังงาน 72 ชม.</p>
        <button type="button" className="replay-btn" onClick={() => scrollToProgress(0)}>
          ↻ วนกลับไปดูอีกรอบ
        </button>
      </section>

      {/* Right-side vertical progress indicator */}
      <nav className="progress-rail" aria-label="เลือกดูชิ้นส่วนนาฬิกา">
        {WATCH_PARTS.map((part, idx) => {
          const isActive = phase === 'part' && activeIndex === idx;
          const isPassed =
            phase === 'finale' || (phase === 'part' && activeIndex !== null && idx < activeIndex);
          return (
            <button
              key={part.id}
              type="button"
              className={`progress-dot-btn ${isActive ? 'active' : ''} ${isPassed ? 'passed' : ''}`}
              onClick={() => jumpToPart(idx)}
              aria-label={`ข้ามไปดู ${part.name}`}
              aria-current={isActive ? 'step' : undefined}
            >
              <span className="progress-dot-label">
                {part.numeral} · {part.name}
              </span>
              <span className="progress-dot" />
            </button>
          );
        })}
      </nav>

      {/* Bottom status bar */}
      <footer className="bottom-bar">
        <span className="bottom-status">
          {phase === 'hero' && (
            <>
              <strong>ประกอบอยู่</strong> · ไถจอเพื่อผ่าเครื่อง
            </>
          )}
          {phase === 'part' && currentPart && (
            <>
              <strong>
                {String((activeIndex ?? 0) + 1).padStart(2, '0')} / {PART_COUNT}
              </strong>{' '}
              · {currentPart.name}
            </>
          )}
          {phase === 'finale' && (
            <>
              <strong>ครบทุกชิ้นแล้ว</strong> · พร้อมใส่ไปปาร์ตี้ 🎄
            </>
          )}
        </span>

        <span className="bottom-status">
          <strong>28,800</strong> vph · ❄️
        </span>
      </footer>

      <div className="progress-line-track" aria-hidden="true">
        <div ref={progressBarRef} className="progress-line-fill" />
      </div>

      {/* Scroll runway */}
      <div ref={trackRef} id="top" className="scroll-track" aria-hidden="true" />
    </>
  );
}
