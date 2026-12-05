import { useEffect, useState } from 'react';
import {
  Building,
  Check,
  Copy,
  FileCheck2,
  Landmark,
  ShieldCheck,
  ShieldOff,
  X,
  ZoomIn,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PublicBankDetails } from '../types/application';
import { EASE_PREMIUM, PopupReveal } from './MotionPrimitives';

interface BankDetailsSectionProps {
  bankDetails: PublicBankDetails;
}

interface LightboxDoc {
  src: string;
  title: string;
  subtitle: string;
  alt: string;
}

export function BankDetailsSection({ bankDetails }: BankDetailsSectionProps) {
  const [copiedField, setCopiedField] = useState<'account' | 'ifsc' | null>(null);
  const [lightboxDoc, setLightboxDoc] = useState<LightboxDoc | null>(null);

  useEffect(() => {
    if (!lightboxDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxDoc(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxDoc]);

  if (!bankDetails.showBankSection) {
    return null;
  }

  const handleCopy = async (value: string, field: 'account' | 'ifsc') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2200);
    } catch {
      // Fallback copy via temporary input for restricted iframe permissions
      const temp = document.createElement('textarea');
      temp.value = value;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand('copy');
        setCopiedField(field);
        window.setTimeout(() => {
          setCopiedField((prev) => (prev === field ? null : prev));
        }, 2200);
      } finally {
        document.body.removeChild(temp);
      }
    }
  };

  return (
    <section
      id="bank-details"
      aria-labelledby="bank-details-heading"
      className="py-14 sm:py-18 bg-gradient-to-b from-[#EAF5E5]/70 via-[#FAF8EF] to-[#FAF8EF] border-t border-[#07552B]/15 scroll-mt-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Highlighted Bank Account Details Card */}
        <PopupReveal>
          <div className="relative rounded-3xl overflow-hidden border-2 border-[#07552B]/25 bg-white/90 backdrop-blur-md shadow-md">
            {/* Institutional Green Top Banner */}
            <div className="bg-gradient-to-r from-[#063D22] via-[#07552B] to-[#126B39] px-6 sm:px-9 py-6 sm:py-7 text-white">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                    <Landmark className="w-6 h-6 text-[#EAF5E5]" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#EAF5E5]/90">
                      अधिकृत संस्थात्मक बँक खाते
                    </p>
                    <h2
                      id="bank-details-heading"
                      className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5"
                    >
                      बँक खाते तपशील
                    </h2>
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 text-xs sm:text-sm font-bold text-[#EAF5E5]">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>स्वामी विवेकानंद पाणी वापर संस्था</span>
                </div>
              </div>
            </div>

            {/* Structured Bank Fields with One-Click Copy Controls */}
            <div className="p-6 sm:p-9">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Account Holder */}
                <div className="rounded-2xl bg-[#FAF8EF] border border-[#07552B]/15 p-5 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#238B45]">
                      खातेदाराचे नाव (Account Holder)
                    </p>
                    <p className="mt-2.5 text-lg sm:text-xl font-extrabold text-[#063D22] leading-snug">
                      {bankDetails.accountHolderName}
                    </p>
                  </div>
                  {(bankDetails.bankName || bankDetails.branchName) && (
                    <div className="mt-4 pt-3 border-t border-[#07552B]/10 flex items-center gap-2 text-xs font-semibold text-[#202820]/80">
                      <Building className="w-4 h-4 text-[#07552B] shrink-0" aria-hidden="true" />
                      <span>
                        {[bankDetails.bankName, bankDetails.branchName].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                  )}
                </div>

                {/* Account Number + Copy Button */}
                <div className="rounded-2xl bg-[#EAF5E5]/75 border border-[#07552B]/20 p-5 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#07552B]">
                      खाते क्रमांक (Account Number)
                    </p>
                    <p className="mt-2.5 text-2xl sm:text-[26px] font-extrabold text-[#063D22] tracking-wider tabular-nums break-all">
                      {bankDetails.accountNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(bankDetails.accountNumber, 'account')}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-[0.98] cursor-pointer ${
                      copiedField === 'account'
                        ? 'bg-[#238B45] text-white'
                        : 'bg-[#07552B] hover:bg-[#063D22] text-white shadow-xs'
                    }`}
                  >
                    {copiedField === 'account' ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>खाते क्रमांक कॉपी झाले!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>खाते क्रमांक कॉपी करा</span>
                      </>
                    )}
                  </button>
                </div>

                {/* IFSC Code + Copy Button */}
                <div className="rounded-2xl bg-[#EAF5E5]/75 border border-[#07552B]/20 p-5 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#07552B]">
                      IFSC कोड (IFSC Code)
                    </p>
                    <p className="mt-2.5 text-2xl sm:text-[26px] font-extrabold text-[#063D22] tracking-wider tabular-nums">
                      {bankDetails.ifscCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(bankDetails.ifscCode, 'ifsc')}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-[0.98] cursor-pointer ${
                      copiedField === 'ifsc'
                        ? 'bg-[#238B45] text-white'
                        : 'bg-[#07552B] hover:bg-[#063D22] text-white shadow-xs'
                    }`}
                  >
                    {copiedField === 'ifsc' ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>IFSC कोड कॉपी झाले!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>IFSC कॉपी करा</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <p className="sr-only" aria-live="polite">
                {copiedField === 'account'
                  ? 'बँक खाते क्रमांक क्लिपबोर्डवर कॉपी केला आहे.'
                  : copiedField === 'ifsc'
                  ? 'IFSC कोड क्लिपबोर्डवर कॉपी केला आहे.'
                  : ''}
              </p>
            </div>
          </div>
        </PopupReveal>

        {/* Official Bank & Transfer Documents Gallery */}
        <div>
          <PopupReveal className="mb-6">
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#063D22] tracking-tight">
              अधिकृत संस्थात्मक कागदपत्रे
            </h3>
            <p className="mt-1 text-sm text-[#202820]/75">
              संस्थेची नोंदणी व हस्तांतरण संदर्भातील अधिकृत कागदपत्रे पाहण्यासाठी प्रतिमेवर क्लिक करा.
            </p>
          </PopupReveal>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Document Card 1: Institution PAN Card (Privacy-Controlled) */}
            <PopupReveal delay={0.05} className="flex flex-col">
              <article className="h-full flex flex-col bg-white rounded-2xl border border-[#07552B]/15 overflow-hidden shadow-xs hover:shadow-md transition-shadow duration-300">
                <div className="px-5 py-4 border-b border-[#07552B]/10 flex items-center justify-between gap-3 bg-[#FAF8EF]/70">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileCheck2 className="w-5 h-5 text-[#07552B] shrink-0" aria-hidden="true" />
                    <h4 className="font-extrabold text-[#063D22] text-sm sm:text-base leading-snug">
                      संस्थेचे PAN कार्ड (आयकर विभाग)
                    </h4>
                  </div>
                  <span className="text-xs font-bold text-[#07552B] shrink-0">
                    {bankDetails.panVisibility === 'masked'
                      ? 'संरक्षित प्रत'
                      : bankDetails.panVisibility === 'hidden'
                      ? 'गोपनीय'
                      : 'अधिकृत प्रत'}
                  </span>
                </div>

                {bankDetails.panVisibility === 'hidden' || !bankDetails.panPublicImageUrl ? (
                  <div className="flex-1 p-8 flex flex-col items-center justify-center text-center bg-[#FAF8EF]/40 min-h-[260px]">
                    <div className="w-12 h-12 rounded-2xl bg-[#EAF5E5] text-[#07552B] flex items-center justify-center">
                      <ShieldOff className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <p className="mt-3 font-bold text-[#063D22] text-base">
                      संस्थेचे PAN कार्ड गोपनीयतेसाठी लपवलेले आहे
                    </p>
                    <p className="mt-1 text-xs sm:text-sm text-[#202820]/75 max-w-sm leading-relaxed">
                      प्रशासकीय सुरक्षा धोरणानुसार हा दस्तऐवज सार्वजनिक प्रदर्शनापासून सुरक्षित ठेवला आहे.
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxDoc({
                        src: bankDetails.panPublicImageUrl,
                        title: 'संस्थेचे PAN कार्ड (स्वामी विवेकानंद पाणी वापर संस्था)',
                        subtitle:
                          bankDetails.panVisibility === 'masked'
                            ? 'संस्थात्मक गोपनीयतेसाठी पूर्ण PAN क्रमांक व QR कोड सर्व्हरस्तरावर संरक्षित केले आहेत.'
                            : 'अधिकृत संस्थात्मक दस्तऐवज',
                        alt: 'स्वामी विवेकानंद पाणी वापर संस्था अधिकृत PAN कार्ड प्रत (Swami Vivekanand Pani Wapar Sanstha PAN Card)',
                      })
                    }
                    className="group relative flex-1 bg-[#F5F7F4] p-4 flex items-center justify-center cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[#07552B]"
                    aria-label="संस्थेचे PAN कार्ड मोठे करून पहा"
                  >
                    <div className="w-full aspect-[1069/720] flex items-center justify-center overflow-hidden rounded-xl border border-[#07552B]/10 bg-white">
                      <img
                        src={bankDetails.panPublicImageUrl}
                        alt="स्वामी विवेकानंद पाणी वापर संस्था अधिकृत PAN कार्ड (Swami Vivekanand Pani Wapar Sanstha Protected PAN Card)"
                        loading="lazy"
                        className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                    <span className="absolute bottom-6 right-6 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#063D22]/90 text-white text-xs font-bold shadow-sm">
                      <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>मोठे पहा</span>
                    </span>
                  </button>
                )}

                <div className="px-5 py-3.5 bg-white border-t border-[#07552B]/10 text-xs text-[#202820]/80 leading-relaxed">
                  {bankDetails.panVisibility === 'masked' ? (
                    <span>
                      <strong>सुरक्षा सूचना :</strong> संस्थेची ओळख व स्थापना दिनांक (25/02/2020) स्पष्ट ठेवून पूर्ण PAN क्रमांक व QR कोड सार्वजनिक सुरक्षेसाठी सर्व्हरस्तरावर संरक्षित केले आहेत.
                    </span>
                  ) : bankDetails.panVisibility === 'hidden' ? (
                    <span>अधिकृत पडताळणीसाठी संस्थेच्या कार्यालयाशी संपर्क साधा.</span>
                  ) : (
                    <span>स्वामी विवेकानंद पाणी वापर संस्था — स्थापना दिनांक 25/02/2020.</span>
                  )}
                </div>
              </article>
            </PopupReveal>

            {/* Document Card 2: Official Transfer Document (हस्तांतरणनामा परीशिष्टे) */}
            {bankDetails.showTransferDocument && bankDetails.transferDocumentUrl && (
              <PopupReveal delay={0.1} className="flex flex-col">
                <article className="h-full flex flex-col bg-white rounded-2xl border border-[#07552B]/15 overflow-hidden shadow-xs hover:shadow-md transition-shadow duration-300">
                  <div className="px-5 py-4 border-b border-[#07552B]/10 flex items-center justify-between gap-3 bg-[#FAF8EF]/70">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileCheck2 className="w-5 h-5 text-[#07552B] shrink-0" aria-hidden="true" />
                      <h4 className="font-extrabold text-[#063D22] text-sm sm:text-base leading-snug">
                        हस्तांतरणनामा परीशिष्टे (अधिकृत दस्तऐवज)
                      </h4>
                    </div>
                    <span className="text-xs font-bold text-[#07552B] shrink-0">जायकवाडी विभाग</span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setLightboxDoc({
                        src: bankDetails.transferDocumentUrl,
                        title: 'हस्तांतरणनामा परीशिष्टे',
                        subtitle:
                          'पक्षकार १: कार्यकारी अभियंता जायकवाडी पाटबंधारे विभाग नाथ नगर (उत्तर) पैठण · पक्षकार २: अध्यक्ष स्वामी विवेकानंद पाणी वापर संस्था विहामांडवा ता. पैठण',
                        alt: 'हस्तांतरणनामा परीशिष्टे — जायकवाडी पाटबंधारे विभाग पैठण व स्वामी विवेकानंद पाणी वापर संस्था विहामांडवा अधिकृत दस्तऐवज',
                      })
                    }
                    className="group relative flex-1 bg-[#F5F7F4] p-4 flex items-center justify-center cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[#07552B]"
                    aria-label="हस्तांतरणनामा परीशिष्टे मोठे करून पहा"
                  >
                    <div className="w-full aspect-[1069/720] flex items-center justify-center overflow-hidden rounded-xl border border-[#07552B]/10 bg-white">
                      <img
                        src={bankDetails.transferDocumentUrl}
                        alt="हस्तांतरणनामा परीशिष्टे — स्वामी विवेकानंद पाणी वापर संस्था विहामांडवा व जायकवाडी पाटबंधारे विभाग पैठण (Official Transfer Document)"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                    <span className="absolute bottom-6 right-6 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#063D22]/90 text-white text-xs font-bold shadow-sm">
                      <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>मोठे पहा</span>
                    </span>
                  </button>

                  <div className="px-5 py-3.5 bg-white border-t border-[#07552B]/10 text-xs text-[#202820]/80 leading-relaxed">
                    कार्यकारी अभियंता जायकवाडी पाटबंधारे विभाग नाथ नगर (उत्तर) पैठण आणि अध्यक्ष स्वामी विवेकानंद पाणी वापर संस्था विहामांडवा यांच्यातील अधिकृत हस्तांतरण दस्तऐवज.
                  </div>
                </article>
              </PopupReveal>
            )}
          </div>
        </div>
      </div>

      {/* Mobile-Friendly Click-to-Zoom Document Lightbox */}
      <AnimatePresence>
        {lightboxDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_PREMIUM }}
            role="dialog"
            aria-modal="true"
            aria-label={lightboxDoc.title}
            onClick={() => setLightboxDoc(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.24, ease: EASE_PREMIUM }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl max-h-[92vh] bg-white rounded-2xl overflow-hidden shadow-2xl border border-white/20 flex flex-col"
            >
              <div className="px-4 sm:px-6 py-3.5 bg-[#063D22] text-white flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h4 className="font-extrabold text-sm sm:text-base truncate">{lightboxDoc.title}</h4>
                  <p className="text-xs text-[#EAF5E5]/85 line-clamp-1 mt-0.5">{lightboxDoc.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxDoc(null)}
                  aria-label="बंद करा"
                  className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="p-3 sm:p-5 bg-[#F5F7F4] overflow-auto flex items-center justify-center">
                <img
                  src={lightboxDoc.src}
                  alt={lightboxDoc.alt}
                  className="max-w-full max-h-[74vh] w-auto h-auto object-contain rounded-lg shadow-sm"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
