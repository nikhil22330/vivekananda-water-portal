import { useEffect, useState } from 'react';
import { Menu, MessageCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { OFFICIAL_WHATSAPP_NUMBER } from '../types/application';
import { normalizeDigits } from '../utils/applicationLogic';
import { PortalRoutePath } from '../utils/seoData';
import { EASE_PREMIUM } from './MotionPrimitives';
import { SansthaLogo } from './SansthaLogo';

interface HeaderProps {
  currentRoute: PortalRoutePath;
  onNavigatePath: (path: string, hash?: string) => void;
  whatsappNumber?: string;
}

export function Header({
  currentRoute,
  onNavigatePath,
  whatsappNumber = OFFICIAL_WHATSAPP_NUMBER,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const cleanWa = normalizeDigits(whatsappNumber || OFFICIAL_WHATSAPP_NUMBER) || OFFICIAL_WHATSAPP_NUMBER;
  const waHref = `https://wa.me/${cleanWa.length === 10 ? `91${cleanWa}` : cleanWa}`;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLinkClick = (path: string, hash?: string) => {
    setMobileMenuOpen(false);
    onNavigatePath(path, hash);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-[#07552B]/15'
          : 'bg-[#FAF8EF]/95 backdrop-blur-sm border-b border-[#07552B]/10'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Uploaded Swami Vivekananda Official Logo + Full Institution Name */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/', '#home');
          }}
          className="flex items-center gap-2.5 min-w-0 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07552B] rounded-lg group"
        >
          <SansthaLogo className="w-11 h-11 shrink-0 transition-transform duration-200 group-hover:scale-[1.04]" />
          <div className="min-w-0 leading-tight">
            <span className="block text-[15px] sm:text-[17px] font-extrabold text-[#063D22] tracking-tight whitespace-nowrap truncate max-w-[210px] sm:max-w-none">
              स्वामी विवेकानंद पाणी वापर संस्था
            </span>
            <span className="block text-[11px] sm:text-xs font-bold text-[#07552B]/85 whitespace-nowrap">
              विहामंडवा / हिरडपुरी
            </span>
          </div>
        </a>

        {/* Zone 2: Primary Desktop Navigation Links (Clean 5-item single line) */}
        <nav
          aria-label="मुख्य नेव्हिगेशन"
          className="hidden xl:flex items-center gap-5 text-sm font-semibold text-[#202820]"
        >
          {[
            { label: 'मुख्यपृष्ठ', href: '/', path: '/', hash: '#home' },
            { label: 'रोटेशन', href: '/#rotation-status', path: '/', hash: '#rotation-status' },
            { label: 'पाणी मागणी अर्ज', href: '/#application-form', path: '/', hash: '#application-form' },
            { label: 'बँक तपशील', href: '/#bank-details', path: '/', hash: '#bank-details' },
            { label: 'संस्थेबद्दल', href: '/about', path: '/about' },
          ].map((item) => {
            const isActive = item.path === '/about' && currentRoute === '/about';
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.path, item.hash);
                }}
                className={`hover:text-[#07552B] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  isActive
                    ? 'text-[#07552B] border-[#07552B]'
                    : 'border-transparent hover:border-[#07552B]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: WhatsApp Contact Link + Mobile Hamburger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp संपर्क ${cleanWa}`}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-bold text-[#07552B] bg-[#EAF5E5] hover:bg-[#d8ecd0] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 tabular-nums"
          >
            <MessageCircle className="w-4 h-4 shrink-0 text-[#238B45]" aria-hidden="true" />
            <span>{cleanWa}</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'मेनू बंद करा' : 'मेनू उघडा'}
            aria-expanded={mobileMenuOpen}
            className="xl:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#063D22] hover:bg-[#EAF5E5] active:scale-95 transition-all cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer with smooth popup transition */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
            transition={{ duration: 0.22, ease: EASE_PREMIUM }}
            className="xl:hidden bg-white border-t border-[#07552B]/15 px-4 py-3 shadow-md"
          >
            <nav aria-label="मोबाईल नेव्हिगेशन" className="flex flex-col gap-1">
              {[
                { label: 'मुख्यपृष्ठ', href: '/', path: '/', hash: '#home' },
                { label: 'रोटेशन (पाणी आवर्तन)', href: '/#rotation-status', path: '/', hash: '#rotation-status' },
                { label: 'संस्थापक', href: '/#founder-history', path: '/', hash: '#founder-history' },
                { label: 'संस्थेच्या कामाचे व्हिडिओ', href: '/#institution-videos', path: '/', hash: '#institution-videos' },
                { label: 'पाणी मागणी अर्ज', href: '/#application-form', path: '/', hash: '#application-form' },
                { label: 'बँक खाते तपशील व कागदपत्रे', href: '/#bank-details', path: '/', hash: '#bank-details' },
                { label: 'संस्थेबद्दल', href: '/about', path: '/about' },
                { label: 'संपर्क', href: '/#contact', path: '/', hash: '#contact' },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.path, item.hash);
                  }}
                  className="px-3 py-2.5 rounded-lg text-base font-semibold text-[#202820] hover:bg-[#EAF5E5] hover:text-[#07552B] transition-colors"
                >
                  {item.label}
                </a>
              ))}
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#EAF5E5] text-[#063D22] text-base font-bold tabular-nums active:scale-[0.98] transition-transform"
              >
                <MessageCircle className="w-4 h-4 text-[#238B45]" aria-hidden="true" />
                <span>WhatsApp : {cleanWa}</span>
              </a>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

