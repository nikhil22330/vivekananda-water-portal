import { ArrowRight, Lock, MapPin, MessageCircle, Phone } from 'lucide-react';
import {
  InstitutionSettings,
  OFFICIAL_WHATSAPP_NUMBER,
  PublicBankDetails,
} from '../types/application';
import { normalizeDigits } from '../utils/applicationLogic';
import { BankDetailsSection } from './BankDetailsSection';
import { BeneficiaryAreaSection } from './BeneficiaryAreaSection';
import { PopupReveal } from './MotionPrimitives';
import { SansthaLogo } from './SansthaLogo';

interface AboutContactSectionProps {
  settings: InstitutionSettings;
  bankDetails: PublicBankDetails;
  onNavigatePath?: (path: string, hash?: string) => void;
  omitBankAndFaq?: boolean;
}

export function AboutContactSection({
  settings,
  bankDetails,
  onNavigatePath,
  omitBankAndFaq = false,
}: AboutContactSectionProps) {
  const cleanWa =
    normalizeDigits(settings.whatsappNumber || OFFICIAL_WHATSAPP_NUMBER) || OFFICIAL_WHATSAPP_NUMBER;
  const waHref = `https://wa.me/${cleanWa.length === 10 ? `91${cleanWa}` : cleanWa}`;

  return (
    <>
      {/* About Institution Section */}
      {!omitBankAndFaq && (
        <section
          id="about"
          aria-labelledby="about-heading"
          className="py-14 sm:py-18 bg-white border-t border-[#07552B]/10 scroll-mt-16"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <PopupReveal className="lg:col-span-6 flex flex-col justify-center">
                <h2
                  id="about-heading"
                  className="text-2xl sm:text-3xl font-extrabold text-[#063D22] tracking-tight"
                >
                  संस्थेबद्दल
                </h2>
                <div className="mt-2.5 w-16 h-1 rounded-full bg-[#238B45]" aria-hidden="true" />

                <p className="mt-5 text-base sm:text-lg text-[#202820] leading-relaxed font-medium">
                  स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी ही शेतकऱ्यांच्या सिंचनाच्या गरजा पूर्ण करण्यासाठी कार्यरत आहे.
                </p>

                <p className="mt-4 text-sm sm:text-base text-[#202820]/80 leading-relaxed">
                  संस्थेच्या कार्यक्षेत्रातील शेतकऱ्यांना खरीप, रब्बी व उन्हाळी हंगामासाठी सुलभ, पारदर्शक आणि वेळेत पाणी मागणी अर्ज सादर करता यावा यासाठी ही ऑनलाइन सुविधा उपलब्ध करून देण्यात आली आहे.
                </p>

                <div className="mt-6 pt-5 border-t border-[#07552B]/10 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#063D22] font-semibold">
                    <span>कार्यक्षेत्र : विहामंडवा / हिरडपुरी</span>
                    <span aria-hidden="true">·</span>
                    <span>ता. पैठण, जि. छत्रपती संभाजीनगर</span>
                  </div>

                  {onNavigatePath && (
                    <a
                      href="/about"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigatePath('/about');
                      }}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[#07552B] hover:text-[#238B45] transition-colors"
                    >
                      <span>सविस्तर माहिती पहा</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </PopupReveal>

              <PopupReveal delay={0.1} className="lg:col-span-6">
                <div className="h-full min-h-[260px] rounded-2xl overflow-hidden border border-[#07552B]/15 shadow-sm hover:shadow-md transition-shadow duration-300 bg-[#EAF5E5]">
                  <img
                    src="/assets/aistudio/IMG-20261128-WA0031_93959922.jpg"
                    alt="स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी शेतकरी बैठक (Farmers Meeting)"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </PopupReveal>
            </div>
          </div>
        </section>
      )}

      {/* Bank Account Details & Official Document Gallery (Immediately Below About Section) */}
      {!omitBankAndFaq && <BankDetailsSection bankDetails={bankDetails} />}

      {/* Beneficiary Agricultural Land Information Section (Immediately Below Bank Account Details) */}
      {!omitBankAndFaq && <BeneficiaryAreaSection />}

      {/* Contact & Data Privacy Section */}
      <section
        id="contact"
        aria-labelledby="contact-heading"
        className="py-12 sm:py-16 bg-[#FAF8EF] border-t border-[#07552B]/10 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Institution Contact Card */}
            <PopupReveal className="lg:col-span-6">
              <div className="h-full bg-white rounded-2xl border border-[#07552B]/15 p-6 sm:p-8 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                <h2
                  id="contact-heading"
                  className="text-xl sm:text-2xl font-extrabold text-[#063D22]"
                >
                  संपर्क
                </h2>
                <div className="mt-2 w-14 h-1 rounded-full bg-[#238B45]" aria-hidden="true" />

                <div className="mt-5 space-y-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#EAF5E5] text-[#07552B] flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-bold text-[#063D22] text-base">
                        स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी
                      </p>
                      <p className="text-sm text-[#202820]/85 mt-0.5">
                        ता. पैठण, जि. छत्रपती संभाजीनगर, महाराष्ट्र
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#EAF5E5] text-[#07552B] flex items-center justify-center shrink-0">
                      <Phone className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#202820]/65">
                        अधिकृत कार्यालयीन WhatsApp क्रमांक
                      </p>
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-lg font-extrabold text-[#07552B] hover:text-[#238B45] tabular-nums mt-0.5 transition-colors"
                      >
                        <span>{cleanWa}</span>
                        <MessageCircle className="w-4 h-4 text-[#238B45]" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </PopupReveal>

            {/* Data Security & Retention Policy Card */}
            <PopupReveal delay={0.08} className="lg:col-span-6">
              <div className="h-full bg-white rounded-2xl border border-[#07552B]/15 p-6 sm:p-8 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#EAF5E5] text-[#07552B] flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-[#063D22]">
                    माहिती गोपनीयता व डेटा संरक्षण धोरण
                  </h3>
                </div>

                <ul className="mt-4 space-y-2.5 text-sm text-[#202820]/85 leading-relaxed">
                  <li>
                    • अर्जदाराचा आधार क्रमांक व जन्म दिनांक केवळ संमतीनंतरच संकलित केला जातो आणि डेटाबेसमध्ये एनक्रिप्ट करून (AES-256-GCM) सुरक्षित ठेवला जातो.
                  </li>
                  <li>
                    • संवेदनशील माहिती केवळ अधिकृत कार्यालयीन कर्मचाऱ्यांसाठीच प्रवेशयोग्य आहे; ती कोणत्याही सार्वजनिक URL मध्ये किंवा WhatsApp संदेशात पाठवली जात नाही.
                  </li>
                  <li>
                    • संस्थेच्या धोरणानुसार अर्जाची माहिती कमाल {settings.retentionDays} दिवस जतन केली जाते; त्यानंतर किंवा शेतकऱ्याच्या विनंतीनुसार अधिकृत प्रक्रियेद्वारे हटवली जाते.
                  </li>
                </ul>
              </div>
            </PopupReveal>
          </div>
        </div>
      </section>

      {/* Institutional Footer with Uploaded Swami Vivekananda Logo & Crawlable Internal Links */}
      <footer className="bg-[#063D22] text-white/95 border-t border-[#238B45]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-5 text-sm">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-center md:text-left">
              <SansthaLogo className="w-12 h-12 border-white/50 shadow-sm" />
              <div>
                <p className="font-extrabold text-white text-base leading-snug">
                  स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी
                </p>
                <p className="text-xs text-white/80 flex items-center justify-center md:justify-start gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-[#EAF5E5] shrink-0" aria-hidden="true" />
                  <span>ता. पैठण, जि. छत्रपती संभाजीनगर, महाराष्ट्र</span>
                </p>
              </div>
            </div>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#07552B] hover:bg-[#238B45] active:scale-[0.98] border border-white/15 font-bold tabular-nums transition-all"
            >
              <MessageCircle className="w-4 h-4 text-[#EAF5E5]" aria-hidden="true" />
              <span>WhatsApp : {cleanWa}</span>
            </a>
          </div>

          <nav
            aria-label="फूटर नेव्हिगेशन"
            className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-center md:justify-between gap-x-6 gap-y-2 text-xs text-[#EAF5E5]/85"
          >
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-semibold">
              <a
                href="/"
                onClick={(e) => {
                  if (!onNavigatePath) return;
                  e.preventDefault();
                  onNavigatePath('/');
                }}
                className="hover:text-white transition-colors"
              >
                मुख्यपृष्ठ
              </a>
              <a
                href="/about"
                onClick={(e) => {
                  if (!onNavigatePath) return;
                  e.preventDefault();
                  onNavigatePath('/about');
                }}
                className="hover:text-white transition-colors"
              >
                संस्थेबद्दल
              </a>
              <a
                href="/#application-form"
                onClick={(e) => {
                  if (!onNavigatePath) return;
                  e.preventDefault();
                  onNavigatePath('/', '#application-form');
                }}
                className="hover:text-white transition-colors"
              >
                पाणी मागणी अर्ज
              </a>
              <a
                href="/#bank-details"
                onClick={(e) => {
                  if (!onNavigatePath) return;
                  e.preventDefault();
                  onNavigatePath('/', '#bank-details');
                }}
                className="hover:text-white transition-colors"
              >
                बँक खाते तपशील
              </a>
            </div>
            <span className="text-[#EAF5E5]/70">स्थापना : 25 फेब्रुवारी 2020</span>
          </nav>
        </div>
      </footer>
    </>
  );
}

