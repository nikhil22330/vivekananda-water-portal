import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { buildWhatsAppUrl } from '../utils/applicationLogic';
import { MODAL_BACKDROP_MOTION, MODAL_PANEL_MOTION } from './MotionPrimitives';

interface WhatsAppShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  applicationNumber: string;
  applicantName: string;
  whatsappNumber: string;
  message: string;
  pdfFile: File | null;
  nativeShareAttempted: boolean;
  apiReason?: string | null;
  onRedownloadPdf: () => void;
  onRetryNativeShare: () => Promise<void>;
}

export function WhatsAppShareModal({
  isOpen,
  onClose,
  applicationNumber,
  whatsappNumber,
  message,
  pdfFile,
  nativeShareAttempted,
  apiReason,
  onRedownloadPdf,
  onRetryNativeShare,
}: WhatsAppShareModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const waUrl = buildWhatsAppUrl(whatsappNumber, message);
  const canNativeFileShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    Boolean(pdfFile && navigator.canShare({ files: [pdfFile] }));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="wa-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wa-modal-title"
          {...MODAL_BACKDROP_MOTION}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            key="wa-modal-panel"
            {...MODAL_PANEL_MOTION}
            className="bg-white rounded-2xl border border-[#07552B]/20 max-w-lg w-full p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#EAF5E5] text-[#07552B] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 id="wa-modal-title" className="text-lg font-extrabold text-[#063D22]">
                    अर्ज WhatsApp वर पाठवा
                  </h3>
                  <p className="text-xs text-[#202820]/70 tabular-nums">
                    अर्ज क्र. {applicationNumber} · WhatsApp : {whatsappNumber}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="बंद करा"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#202820]/70 hover:bg-[#FAF8EF] active:scale-95 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Honest Cloud API notice when automatic server-side delivery isn't configured or failed */}
            {apiReason && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-3 text-xs sm:text-sm text-amber-950"
              >
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{apiReason}</span>
              </div>
            )}

            {/* Transparent manual fallback steps — never falsely claiming automatic delivery */}
            <div className="mt-4 rounded-xl bg-[#FAF8EF] border border-[#07552B]/15 p-3.5 text-sm text-[#202820] leading-relaxed">
              <p className="font-semibold text-[#063D22]">
                {nativeShareAttempted
                  ? 'आपली PDF प्रत डाउनलोड झाली आहे. WhatsApp मध्ये फाइल जोडण्यासाठी खालील पायऱ्या वापरा:'
                  : 'तुमची अधिकृत PDF प्रत तयार व डाउनलोड झाली आहे. संस्थेच्या WhatsApp क्रमांकावर PDF पाठवण्यासाठी खालील पायऱ्या वापरा:'}
              </p>
              <ol className="mt-2 space-y-1 text-xs sm:text-sm list-decimal list-inside text-[#202820]/85">
                <li>
                  डाउनलोड झालेली फाइल (<span className="font-semibold tabular-nums">{applicationNumber}.pdf</span>) तुमच्या फोन/संगणकात जतन झाली आहे.
                </li>
                <li>
                  खालील <strong>“WhatsApp चॅट उघडा”</strong> बटणावर क्लिक करा (संस्थेचा क्रमांक <strong className="tabular-nums">{whatsappNumber}</strong> व संदेश आपोआप भरलेला येईल).
                </li>
                <li>
                  WhatsApp मध्ये अटॅचमेंट (📎) वापरून डाउनलोड केलेली PDF फाइल जोडून पाठवा.
                </li>
              </ol>
            </div>

            {/* Prefilled Marathi Message Preview (zero Aadhaar/DOB PII) */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-[#063D22]">
                  WhatsApp संदेश (वैयक्तिक आधार माहिती वगळून):
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#07552B] hover:underline cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'कॉपी झाले' : 'संदेश कॉपी करा'}</span>
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm bg-[#EAF5E5]/50 border border-[#07552B]/15 rounded-xl p-3 text-[#202820]">
                {message}
              </pre>
            </div>

            {/* Action buttons */}
            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              {canNativeFileShare && (
                <button
                  type="button"
                  onClick={() => void onRetryNativeShare()}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#07552B] hover:bg-[#063D22] active:scale-[0.98] text-white text-sm font-bold transition-all cursor-pointer"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>मोबाईल Share ने PDF पाठवा</span>
                </button>
              )}

              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#238B45] hover:bg-[#1d7539] active:scale-[0.98] text-white text-sm font-bold transition-all"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp चॅट उघडा ({whatsappNumber})</span>
              </a>

              <button
                type="button"
                onClick={onRedownloadPdf}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#FAF8EF] hover:bg-[#EAF5E5] active:scale-[0.98] text-[#063D22] border border-[#07552B]/25 text-sm font-semibold transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>PDF पुन्हा डाउनलोड</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
