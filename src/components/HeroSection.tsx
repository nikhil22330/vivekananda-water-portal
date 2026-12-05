import { ArrowDown, FileText } from 'lucide-react';
import { motion } from 'motion/react';
import { EASE_PREMIUM } from './MotionPrimitives';
import { SansthaLogo } from './SansthaLogo';

export function HeroSection() {
  const scrollToSection = (id: string) => {
    const el = document.querySelector(id);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-[#063D22] min-h-[520px] sm:min-h-[580px] lg:min-h-[620px] flex items-center"
    >
      {/* Full-width original institution meeting photograph with slow zoom animation */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src="/assets/aistudio/IMG-20261128-WA0031_93959922.jpg"
          alt="स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी सभा"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center animate-hero-zoom"
        />
        {/* Measured dark green transparent scrim for WCAG AA legibility */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#063D22]/78 via-[#07552B]/65 to-[#063D22]/90" />
      </div>

      {/* Hero Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22 text-center">
        {/* Official Swami Vivekananda Institution Logo Emblem */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, filter: 'blur(8px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.55, ease: EASE_PREMIUM }}
          className="flex justify-center mb-5"
        >
          <SansthaLogo className="w-20 h-20 sm:w-24 sm:h-24 border-[3px] border-white/80 shadow-xl ring-4 ring-white/15" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.985, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.62, delay: 0.08, ease: EASE_PREMIUM }}
        >
          <h1
            className="text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-white tracking-tight leading-tight drop-shadow-md"
            style={{ textWrap: 'balance' }}
          >
            स्वामी विवेकानंद पाणी वापर संस्था
          </h1>

          <div className="mt-4 flex items-center justify-center gap-4">
            <span className="hidden sm:block h-px w-16 bg-white/55" aria-hidden="true" />
            <p className="inline-block px-5 py-1.5 rounded-full bg-[#063D22]/85 border border-white/45 text-lg sm:text-2xl font-bold text-[#EAF5E5] tracking-wide shadow-xs">
              विहामंडवा / हिरडपुरी
            </p>
            <span className="hidden sm:block h-px w-16 bg-white/55" aria-hidden="true" />
          </div>

          <p className="mt-5 text-base sm:text-xl font-medium text-white/95 max-w-2xl mx-auto leading-relaxed">
            शेतकऱ्यांसाठी पाणी मागणी अर्ज आता ऑनलाइन
          </p>

          <p className="mt-2 text-sm text-[#EAF5E5]/85">
            ता. पैठण, जि. छत्रपती संभाजीनगर, महाराष्ट्र
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20, filter: 'blur(5px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.62, delay: 0.18, ease: EASE_PREMIUM }}
          className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <button
            type="button"
            onClick={() => scrollToSection('#application-form')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-[#238B45] hover:bg-[#1e7a3c] active:scale-[0.98] text-white text-base sm:text-lg font-bold shadow-lg hover:shadow-xl border border-white/25 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>पाणी मागणी अर्ज भरा</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('#about')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-white/12 hover:bg-white/20 active:scale-[0.98] text-white text-base font-semibold border border-white/35 backdrop-blur-xs transition-all duration-200 cursor-pointer whitespace-nowrap"
          >
            <span>संस्थेबद्दल जाणून घ्या</span>
            <ArrowDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </motion.div>
      </div>

      {/* Subtle water-inspired curved divider into Cream Canvas */}
      <div className="absolute bottom-0 left-0 right-0 overflow-hidden leading-none pointer-events-none" aria-hidden="true">
        <svg
          viewBox="0 0 1440 54"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[106%] h-7 sm:h-11 animate-wave-gentle"
          preserveAspectRatio="none"
        >
          <path
            d="M0 24C240 52 480 4 720 26C960 48 1200 10 1440 28V54H0V24Z"
            fill="#FAF8EF"
          />
        </svg>
      </div>
    </section>
  );
}
