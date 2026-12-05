import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Eye,
  EyeOff,
  FileDown,
  Loader2,
  MessageCircle,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sprout,
  Trash2,
  User,
} from 'lucide-react';
import {
  InstitutionSettings,
  LandRecord,
  MemberStatus,
  Salutation,
  SeasonType,
  ValidationErrors,
  WaterApplicationFormData,
} from '../types/application';
import {
  buildReceiptFromApplication,
  buildWhatsAppMessage,
  createEmptyLandRecord,
  createInitialFormData,
  normalizeDigits,
  renumberLandRecords,
  toMarathiDigits,
  validateApplicationForm,
} from '../utils/applicationLogic';
import { submitWaterApplication } from '../services/firestoreService';
import { sendApplicationPdfViaWhatsAppApi } from '../services/portalApi';
import { WhatsAppShareModal } from './WhatsAppShareModal';

interface WaterApplicationSectionProps {
  settings: InstitutionSettings;
}

const SALUTATIONS: Salutation[] = ['श्री.', 'सौ.', 'श्रीमती'];
const SEASONS: SeasonType[] = ['खरीप', 'रब्बी', 'उन्हाळी'];
const MEMBER_STATUSES: MemberStatus[] = ['असून', 'नसून'];

export function WaterApplicationSection({ settings }: WaterApplicationSectionProps) {
  const [form, setForm] = useState<WaterApplicationFormData>(() => createInitialFormData(settings));
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [showAadhaar, setShowAadhaar] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Track last successfully saved submission so Download & WhatsApp share reuse the same unique App No.
  const [savedSubmission, setSavedSubmission] = useState<{
    applicationNumber: string;
    pdfBlob: Blob | null;
    pdfFile: File | null;
  } | null>(null);

  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [whatsappFeedback, setWhatsappFeedback] = useState<{
    type: 'success' | 'warning';
    text: string;
  } | null>(null);
  const [waApiReason, setWaApiReason] = useState<string | null>(null);
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [nativeShareAttempted, setNativeShareAttempted] = useState(false);

  const updateField = <K extends keyof WaterApplicationFormData>(
    key: K,
    value: WaterApplicationFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setSubmitError(null);
    // If farmer edits form after saving, clear cached PDF so next click saves & regenerates cleanly
    if (savedSubmission) {
      setSavedSubmission(null);
    }
  };

  const updateLandRow = (index: number, field: keyof LandRecord, value: string) => {
    setForm((prev) => {
      const next = prev.landRecords.map((row, idx) =>
        idx === index ? { ...row, [field]: value } : row
      );
      return { ...prev, landRecords: next };
    });
    setErrors((prev) => ({ ...prev, landRecords: undefined }));
    if (savedSubmission) {
      setSavedSubmission(null);
    }
  };

  const handleAddRow = () => {
    if (form.landRecords.length >= 25) return;
    setForm((prev) => ({
      ...prev,
      landRecords: [...prev.landRecords, createEmptyLandRecord(prev.landRecords.length + 1)],
    }));
    if (savedSubmission) {
      setSavedSubmission(null);
    }
  };

  const handleDeleteRow = (index: number) => {
    setForm((prev) => {
      if (prev.landRecords.length <= 1) {
        return { ...prev, landRecords: [createEmptyLandRecord(1)] };
      }
      const remaining = prev.landRecords.filter((_, idx) => idx !== index);
      return { ...prev, landRecords: renumberLandRecords(remaining) };
    });
    if (savedSubmission) {
      setSavedSubmission(null);
    }
  };

  const handleReset = () => {
    setForm(createInitialFormData(settings));
    setErrors({});
    setSubmitError(null);
    setSavedSubmission(null);
    setWhatsappFeedback(null);
    setWaApiReason(null);
    setShowAadhaar(false);
  };

  const triggerBrowserPdfDownload = (blob: Blob, appNumber: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${appNumber}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const ensureSavedAndPdfGenerated = async (): Promise<{
    applicationNumber: string;
    pdfBlob: Blob;
    pdfFile: File;
  } | null> => {
    const validationErrors = validateApplicationForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError('कृपया लाल रंगात दर्शविलेली आवश्यक माहिती अचूक भरा.');
      return null;
    }

    if (savedSubmission?.pdfBlob && savedSubmission.pdfFile) {
      return {
        applicationNumber: savedSubmission.applicationNumber,
        pdfBlob: savedSubmission.pdfBlob,
        pdfFile: savedSubmission.pdfFile,
      };
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // 1. Save atomically to Firestore with server-side AES-256-GCM encryption for Aadhaar & DOB
      const { applicationNumber, receipt } = await submitWaterApplication(form, settings);

      // 2. Generate genuine selectable-text Marathi Unicode A4 PDF via backend pdfkit engine
      const pdfResp = await fetch('/api/pdf/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'full',
          applicationNumber,
          salutation: form.salutation,
          applicantName: form.applicantName.trim(),
          villageAddress: form.villageAddress.trim(),
          mobile: normalizeDigits(form.mobile),
          memberNumber: form.memberNumber.trim(),
          distributionNumber: form.distributionNumber.trim(),
          outletNumber: form.outletNumber.trim(),
          dob: form.dob,
          aadhaar: normalizeDigits(form.aadhaar),
          applicationDate: form.applicationDate,
          season: form.season,
          memberStatus: form.memberStatus,
          landRecords: form.landRecords,
          applicantRemarks: '',
          receipt,
          settings,
        }),
      });

      if (!pdfResp.ok) {
        throw new Error('PDF फाइल तयार करताना तांत्रिक अडचण आली.');
      }

      const pdfBlob = await pdfResp.blob();
      const pdfFile = new File([pdfBlob], `${applicationNumber}.pdf`, {
        type: 'application/pdf',
      });

      setSavedSubmission({ applicationNumber, pdfBlob, pdfFile });
      return { applicationNumber, pdfBlob, pdfFile };
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'अर्ज सादर करताना तांत्रिक अडचण आली. कृपया पुन्हा प्रयत्न करा.'
      );
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadPdf = async () => {
    const result = await ensureSavedAndPdfGenerated();
    if (!result) return;
    triggerBrowserPdfDownload(result.pdfBlob, result.applicationNumber);
  };

  const handleShareWhatsApp = async () => {
    setWhatsappFeedback(null);
    setWaApiReason(null);

    const result = await ensureSavedAndPdfGenerated();
    if (!result) return;

    const fullName = `${form.salutation} ${form.applicantName.trim()}`.trim();
    const message = buildWhatsAppMessage(result.applicationNumber, fullName);
    const receiptForApi = buildReceiptFromApplication(form, result.applicationNumber, settings);

    // Step 1: Attempt official server-side WhatsApp Business Cloud API PDF delivery
    setSendingWhatsApp(true);
    try {
      const apiRes = await sendApplicationPdfViaWhatsAppApi({
        mode: 'full',
        applicationNumber: result.applicationNumber,
        salutation: form.salutation,
        applicantName: form.applicantName.trim(),
        villageAddress: form.villageAddress.trim(),
        mobile: normalizeDigits(form.mobile),
        memberNumber: form.memberNumber.trim(),
        distributionNumber: form.distributionNumber.trim(),
        outletNumber: form.outletNumber.trim(),
        dob: form.dob,
        aadhaar: normalizeDigits(form.aadhaar),
        applicationDate: form.applicationDate,
        season: form.season,
        memberStatus: form.memberStatus,
        landRecords: form.landRecords,
        applicantRemarks: '',
        receipt: receiptForApi,
        settings,
      });

      if (apiRes.delivered && apiRes.messageId) {
        setWhatsappFeedback({
          type: 'success',
          text: `अर्जाची अधिकृत PDF प्रत संस्थेच्या WhatsApp (${apiRes.recipient || settings.whatsappNumber}) वर यशस्वीरीत्या पाठवली गेली आहे · Message ID: ${apiRes.messageId}`,
        });
        return;
      }

      const honestReason = !apiRes.configured
        ? 'स्वयंचलित WhatsApp Business Cloud API सर्व्हरवर कॉन्फिगर केलेले नाही. कृपया खालील डाउनलोड केलेल्या PDF प्रतीद्वारे संस्थेच्या WhatsApp वर अर्ज पाठवा.'
        : apiRes.error || 'WhatsApp Business API द्वारे स्वयंचलित पाठवणी अयशस्वी झाली. कृपया खालील पर्यायाने PDF पाठवा.';

      setWaApiReason(honestReason);
      setWhatsappFeedback({
        type: 'warning',
        text: honestReason,
      });
    } catch {
      const fallbackReason =
        'WhatsApp सर्व्हरशी संपर्क होऊ शकला नाही. कृपया डाउनलोड केलेल्या PDF प्रतीद्वारे संस्थेच्या WhatsApp वर अर्ज पाठवा.';
      setWaApiReason(fallbackReason);
      setWhatsappFeedback({
        type: 'warning',
        text: fallbackReason,
      });
    } finally {
      setSendingWhatsApp(false);
    }

    // Step 2: Honest fallback — try native mobile Web Share Sheet with actual PDF File attachment
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [result.pdfFile] })
    ) {
      setNativeShareAttempted(true);
      try {
        await navigator.share({
          title: `पाणी मागणी अर्ज - ${result.applicationNumber}`,
          text: message,
          files: [result.pdfFile],
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    // Step 3: Desktop or browsers without native file share: download PDF and open honest handoff modal
    setNativeShareAttempted(false);
    triggerBrowserPdfDownload(result.pdfBlob, result.applicationNumber);
    setWaModalOpen(true);
  };

  const fullNameForWa = `${form.salutation} ${form.applicantName.trim()}`.trim();
  const waMessage = savedSubmission
    ? buildWhatsAppMessage(savedSubmission.applicationNumber, fullNameForWa)
    : '';

  return (
    <section
      id="application-form"
      aria-labelledby="form-section-heading"
      className="py-10 sm:py-14 bg-[#FAF8EF] scroll-mt-16"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-3 border-b border-[#07552B]/15">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#07552B] text-white flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="form-section-heading"
                className="text-2xl sm:text-3xl font-extrabold text-[#063D22] tracking-tight"
              >
                पाणी मागणी अर्ज
              </h2>
              <p className="text-xs sm:text-sm text-[#202820]/75">
                सर्व माहिती मराठी किंवा इंग्रजीत भरा.
              </p>
            </div>
          </div>

          {savedSubmission && (
            <div
              role="status"
              className="flex items-center gap-2 bg-[#EAF5E5] border border-[#238B45]/40 text-[#063D22] rounded-xl px-4 py-2 text-sm font-bold tabular-nums"
            >
              <CheckCircle2 className="w-4 h-4 text-[#238B45] shrink-0" aria-hidden="true" />
              <span>अर्ज नोंदणी यशस्वी · अर्ज क्र. {savedSubmission.applicationNumber}</span>
            </div>
          )}
        </div>

        {/* Interactive Farmer Application Form */}
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void handleDownloadPdf();
          }}
          className="bg-white rounded-2xl border border-[#07552B]/15 shadow-xs p-4 sm:p-6 lg:p-8 space-y-6"
        >
            {/* Group 1: अर्जदाराची माहिती */}
            <div>
              <div className="flex items-center gap-2 bg-[#EAF5E5] text-[#063D22] px-3.5 py-2.5 rounded-xl font-bold text-base mb-4">
                <User className="w-5 h-5 text-[#07552B] shrink-0" aria-hidden="true" />
                <span>अर्जदाराची माहिती</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. अर्जदार: श्री. / सौ. / श्रीमती + पूर्ण नाव */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="applicant-name"
                    className="block text-sm font-bold text-[#202820] mb-1.5"
                  >
                    १. अर्जदार : श्री. / सौ. / श्रीमती <span className="text-[#E02020]">*</span>
                  </label>
                  <div className="flex gap-2">
                    <select
                      aria-label="संबोधन निवडा"
                      value={form.salutation}
                      onChange={(e) => updateField('salutation', e.target.value as Salutation)}
                      className="w-28 h-11 rounded-xl border border-[#07552B]/25 bg-[#FAF8EF] px-3 text-sm font-semibold text-[#202820] focus:outline-none focus:ring-2 focus:ring-[#07552B]"
                    >
                      {SALUTATIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <input
                      id="applicant-name"
                      type="text"
                      required
                      maxLength={120}
                      placeholder="अर्जदाराचे पूर्ण नाव लिहा"
                      value={form.applicantName}
                      onChange={(e) => updateField('applicantName', e.target.value)}
                      className={`flex-1 h-11 rounded-xl border px-3.5 text-sm sm:text-base bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B] ${
                        errors.applicantName ? 'border-[#E02020]' : 'border-[#07552B]/25'
                      }`}
                    />
                  </div>
                  {errors.applicantName && (
                    <p className="mt-1 text-xs font-semibold text-[#E02020]">{errors.applicantName}</p>
                  )}
                </div>

                {/* 2. रा. (गाव / पत्ता) */}
                <div>
                  <label
                    htmlFor="village-address"
                    className="block text-sm font-bold text-[#202820] mb-1.5"
                  >
                    २. रा. (गाव / पत्ता) <span className="text-[#E02020]">*</span>
                  </label>
                  <input
                    id="village-address"
                    type="text"
                    required
                    maxLength={200}
                    placeholder="उदा. विहामंडवा / हिरडपुरी"
                    value={form.villageAddress}
                    onChange={(e) => updateField('villageAddress', e.target.value)}
                    className={`w-full h-11 rounded-xl border px-3.5 text-sm sm:text-base bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B] ${
                      errors.villageAddress ? 'border-[#E02020]' : 'border-[#07552B]/25'
                    }`}
                  />
                  {errors.villageAddress && (
                    <p className="mt-1 text-xs font-semibold text-[#E02020]">{errors.villageAddress}</p>
                  )}
                </div>

                {/* 3. फोन / मो. */}
                <div>
                  <label
                    htmlFor="mobile-number"
                    className="block text-sm font-bold text-[#202820] mb-1.5"
                  >
                    ३. फोन / मो. <span className="text-[#E02020]">*</span>
                  </label>
                  <input
                    id="mobile-number"
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={10}
                    placeholder="१० अंकी मोबाईल नंबर"
                    value={form.mobile}
                    onChange={(e) => updateField('mobile', normalizeDigits(e.target.value).slice(0, 10))}
                    className={`w-full h-11 rounded-xl border px-3.5 text-sm sm:text-base tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B] ${
                      errors.mobile ? 'border-[#E02020]' : 'border-[#07552B]/25'
                    }`}
                  />
                  {errors.mobile && (
                    <p className="mt-1 text-xs font-semibold text-[#E02020]">{errors.mobile}</p>
                  )}
                </div>

                {/* 4. सभासद क्र. */}
                <div>
                  <label
                    htmlFor="member-number"
                    className="block text-sm font-bold text-[#202820] mb-1.5"
                  >
                    ४. सभासद क्र.
                  </label>
                  <input
                    id="member-number"
                    type="text"
                    maxLength={40}
                    placeholder="सभासद क्रमांक"
                    value={form.memberNumber}
                    onChange={(e) => updateField('memberNumber', e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm sm:text-base tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
                  />
                </div>

                {/* 5. वितरिका क्र. */}
                <div>
                  <label
                    htmlFor="distribution-number"
                    className="block text-sm font-bold text-[#202820] mb-1.5"
                  >
                    ५. वितरिका क्र. <span className="text-[#E02020]">*</span>
                  </label>
                  <input
                    id="distribution-number"
                    type="text"
                    required
                    maxLength={40}
                    placeholder="उदा. 11"
                    value={form.distributionNumber}
                    onChange={(e) => updateField('distributionNumber', e.target.value)}
                    className={`w-full h-11 rounded-xl border px-3.5 text-sm sm:text-base tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B] ${
                      errors.distributionNumber ? 'border-[#E02020]' : 'border-[#07552B]/25'
                    }`}
                  />
                  {errors.distributionNumber && (
                    <p className="mt-1 text-xs font-semibold text-[#E02020]">
                      {errors.distributionNumber}
                    </p>
                  )}
                </div>

                {/* 6. आउटलेट नंबर */}
                <div>
                  <label
                    htmlFor="outlet-number"
                    className="block text-sm font-bold text-[#202820] mb-1.5"
                  >
                    ६. आउटलेट नंबर
                  </label>
                  <input
                    id="outlet-number"
                    type="text"
                    maxLength={40}
                    placeholder="आउटलेट क्रमांक"
                    value={form.outletNumber}
                    onChange={(e) => updateField('outletNumber', e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm sm:text-base tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
                  />
                </div>

                {/* 7. जन्म दि. */}
                <div>
                  <label
                    htmlFor="dob-input"
                    className="block text-sm font-bold text-[#202820] mb-1.5"
                  >
                    ७. जन्म दि. <span className="text-[#E02020]">*</span>
                  </label>
                  <input
                    id="dob-input"
                    type="date"
                    required
                    max={new Date().toISOString().slice(0, 10)}
                    value={form.dob}
                    onChange={(e) => updateField('dob', e.target.value)}
                    className={`w-full h-11 rounded-xl border px-3.5 text-sm sm:text-base tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B] ${
                      errors.dob ? 'border-[#E02020]' : 'border-[#07552B]/25'
                    }`}
                  />
                  {errors.dob && (
                    <p className="mt-1 text-xs font-semibold text-[#E02020]">{errors.dob}</p>
                  )}
                </div>

                {/* 8. आधार क्र. (12-digit validated + privacy toggle) */}
                <div>
                  <label
                    htmlFor="aadhaar-input"
                    className="block text-sm font-bold text-[#202820] mb-1.5"
                  >
                    ८. आधार क्र. (१२ अंकी) <span className="text-[#E02020]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="aadhaar-input"
                      type={showAadhaar ? 'text' : 'password'}
                      inputMode="numeric"
                      autoComplete="off"
                      required
                      maxLength={12}
                      placeholder="१२ अंकी आधार क्रमांक"
                      value={form.aadhaar}
                      onChange={(e) =>
                        updateField('aadhaar', normalizeDigits(e.target.value).slice(0, 12))
                      }
                      className={`w-full h-11 rounded-xl border pl-3.5 pr-11 text-sm sm:text-base tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B] ${
                        errors.aadhaar ? 'border-[#E02020]' : 'border-[#07552B]/25'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowAadhaar((prev) => !prev)}
                      aria-label={showAadhaar ? 'आधार क्रमांक लपवा' : 'आधार क्रमांक दाखवा'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#202820]/65 hover:bg-[#FAF8EF] cursor-pointer"
                    >
                      {showAadhaar ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.aadhaar ? (
                    <p className="mt-1 text-xs font-semibold text-[#E02020]">{errors.aadhaar}</p>
                  ) : (
                    <p className="mt-1 text-[11px] text-[#07552B]">
                      आधार माहिती डेटाबेसमध्ये एनक्रिप्ट करून सुरक्षित ठेवली जाते.
                    </p>
                  )}
                </div>

                {/* 9. दिनांक (Farmer-entered date — strictly separate from fixed 25/02/2020) */}
                <div>
                  <label
                    htmlFor="application-date"
                    className="block text-sm font-bold text-[#202820] mb-1.5"
                  >
                    ९. दिनांक (अर्जाचा दिनांक) <span className="text-[#E02020]">*</span>
                  </label>
                  <input
                    id="application-date"
                    type="date"
                    required
                    value={form.applicationDate}
                    onChange={(e) => updateField('applicationDate', e.target.value)}
                    className={`w-full h-11 rounded-xl border px-3.5 text-sm sm:text-base tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B] ${
                      errors.applicationDate ? 'border-[#E02020]' : 'border-[#07552B]/25'
                    }`}
                  />
                  {errors.applicationDate && (
                    <p className="mt-1 text-xs font-semibold text-[#E02020]">
                      {errors.applicationDate}
                    </p>
                  )}
                </div>

                {/* 10. हंगाम */}
                <div>
                  <span className="block text-sm font-bold text-[#202820] mb-1.5">
                    १०. हंगाम <span className="text-[#E02020]">*</span>
                  </span>
                  <div
                    role="group"
                    aria-label="हंगाम निवडा"
                    className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#FAF8EF] border border-[#07552B]/20"
                  >
                    {SEASONS.map((seasonOption) => (
                      <button
                        key={seasonOption}
                        type="button"
                        onClick={() => updateField('season', seasonOption)}
                        className={`h-9 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                          form.season === seasonOption
                            ? 'bg-[#07552B] text-white shadow-xs'
                            : 'text-[#202820] hover:bg-[#EAF5E5]'
                        }`}
                      >
                        {seasonOption}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 11. सभासद स्थिती */}
                <div>
                  <span className="block text-sm font-bold text-[#202820] mb-1.5">
                    ११. सभासद स्थिती <span className="text-[#E02020]">*</span>
                  </span>
                  <div
                    role="group"
                    aria-label="सभासद स्थिती निवडा"
                    className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#FAF8EF] border border-[#07552B]/20"
                  >
                    {MEMBER_STATUSES.map((statusOption) => (
                      <button
                        key={statusOption}
                        type="button"
                        onClick={() => updateField('memberStatus', statusOption)}
                        className={`h-9 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                          form.memberStatus === statusOption
                            ? 'bg-[#07552B] text-white shadow-xs'
                            : 'text-[#202820] hover:bg-[#EAF5E5]'
                        }`}
                      >
                        सभासद {statusOption}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Group 2: शेतीचा तपशील (ऑनलाइन फॉर्म — सर्व रकाने ऐच्छिक; शेरा फक्त अधिकृत PDF मध्ये) */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#EAF5E5] text-[#063D22] px-3.5 py-2.5 rounded-xl mb-3">
                <div className="flex items-center gap-2 font-bold text-base">
                  <Sprout className="w-5 h-5 text-[#07552B] shrink-0" aria-hidden="true" />
                  <span>शेतीचा तपशील (सर्व रकाने ऐच्छिक)</span>
                </div>
                <span className="text-xs font-semibold text-[#07552B]">
                  उजवीकडे स्क्रोल करा →
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#07552B]/20">
                <table className="w-full min-w-[820px] border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#07552B] text-white text-center font-bold">
                      <th rowSpan={2} className="sticky left-0 z-10 bg-[#07552B] border border-white/20 px-2 py-2 w-10">
                        १. अ. क्र.
                      </th>
                      <th rowSpan={2} className="border border-white/20 px-2 py-2 w-36">
                        २. पाण्याचा उद्भव (कालवा/वितरिका/लघु वितरिका क्र.)
                      </th>
                      <th rowSpan={2} className="border border-white/20 px-2 py-2 w-20">
                        ३. दारे क्रमांक
                      </th>
                      <th rowSpan={2} className="border border-white/20 px-2 py-2 w-28">
                        ४. सर्व्हे/गट क्र. व पोट हिस्सा क्र.
                      </th>
                      <th colSpan={2} className="border border-white/20 px-2 py-1.5">
                        ५-६. एकूण क्षेत्र (७/१२ उतारानुसार)
                      </th>
                      <th colSpan={2} className="border border-white/20 px-2 py-1.5">
                        ७-८. प्रत्यक्ष लाभधारकाचे / ताब्यातील क्षेत्र
                      </th>
                      <th rowSpan={2} className="border border-white/20 px-2 py-2 w-28">
                        ९. पिकाचे नाव
                      </th>
                      <th colSpan={2} className="border border-white/20 px-2 py-1.5">
                        १०-११. पाणी मागणी क्षेत्र
                      </th>
                      <th rowSpan={2} className="border border-white/20 px-2 py-2 w-12">
                        हटवा
                      </th>
                    </tr>
                    <tr className="bg-[#063D22] text-white text-center font-semibold">
                      <th className="border border-white/20 px-1.5 py-1 w-16">हेक्टर</th>
                      <th className="border border-white/20 px-1.5 py-1 w-14">आर</th>
                      <th className="border border-white/20 px-1.5 py-1 w-16">हेक्टर</th>
                      <th className="border border-white/20 px-1.5 py-1 w-14">आर</th>
                      <th className="border border-white/20 px-1.5 py-1 w-16">हेक्टर</th>
                      <th className="border border-white/20 px-1.5 py-1 w-14">आर</th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.landRecords.map((row, index) => (
                      <tr key={row.serialNo} className="bg-white odd:bg-[#FAF8EF]/45">
                        <td className="sticky left-0 z-10 bg-[#EAF5E5]/95 border border-[#07552B]/15 text-center font-bold text-[#063D22] tabular-nums">
                          {toMarathiDigits(row.serialNo)}.
                        </td>
                        <td className="border border-[#07552B]/15 p-1">
                          <input
                            type="text"
                            aria-label={`नोंद ${row.serialNo} पाण्याचा उद्भव`}
                            placeholder="वितरिका क्र."
                            maxLength={120}
                            value={row.waterSource}
                            onChange={(e) => updateLandRow(index, 'waterSource', e.target.value)}
                            className="w-full h-9 rounded-lg border border-[#07552B]/20 px-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#07552B]"
                          />
                        </td>
                        <td className="border border-[#07552B]/15 p-1">
                          <input
                            type="text"
                            aria-label={`नोंद ${row.serialNo} दारे क्रमांक`}
                            placeholder="दारे क्र."
                            maxLength={40}
                            value={row.gateNumber}
                            onChange={(e) => updateLandRow(index, 'gateNumber', e.target.value)}
                            className="w-full h-9 rounded-lg border border-[#07552B]/20 px-2 text-xs tabular-nums bg-white focus:outline-none focus:ring-1 focus:ring-[#07552B]"
                          />
                        </td>
                        <td className="border border-[#07552B]/15 p-1">
                          <input
                            type="text"
                            aria-label={`नोंद ${row.serialNo} सर्व्हे किंवा गट क्रमांक`}
                            placeholder="उदा. 42/1"
                            maxLength={80}
                            value={row.surveyGatNumber}
                            onChange={(e) => updateLandRow(index, 'surveyGatNumber', e.target.value)}
                            className="w-full h-9 rounded-lg border border-[#07552B]/20 px-2 text-xs tabular-nums bg-white focus:outline-none focus:ring-1 focus:ring-[#07552B]"
                          />
                        </td>
                        <td className="border border-[#07552B]/15 p-1">
                          <input
                            type="text"
                            inputMode="decimal"
                            aria-label={`नोंद ${row.serialNo} एकूण क्षेत्र हेक्टर`}
                            placeholder="0"
                            maxLength={10}
                            value={row.totalAreaHectare}
                            onChange={(e) =>
                              updateLandRow(index, 'totalAreaHectare', e.target.value)
                            }
                            className="w-full h-9 rounded-lg border border-[#07552B]/20 px-1.5 text-center text-xs tabular-nums bg-white focus:outline-none focus:ring-1 focus:ring-[#07552B]"
                          />
                        </td>
                        <td className="border border-[#07552B]/15 p-1">
                          <input
                            type="text"
                            inputMode="decimal"
                            aria-label={`नोंद ${row.serialNo} एकूण क्षेत्र आर`}
                            placeholder="00"
                            maxLength={10}
                            value={row.totalAreaAre}
                            onChange={(e) => updateLandRow(index, 'totalAreaAre', e.target.value)}
                            className="w-full h-9 rounded-lg border border-[#07552B]/20 px-1.5 text-center text-xs tabular-nums bg-white focus:outline-none focus:ring-1 focus:ring-[#07552B]"
                          />
                        </td>
                        <td className="border border-[#07552B]/15 p-1">
                          <input
                            type="text"
                            inputMode="decimal"
                            aria-label={`नोंद ${row.serialNo} प्रत्यक्ष ताब्यातील क्षेत्र हेक्टर`}
                            placeholder="0"
                            maxLength={10}
                            value={row.possessionAreaHectare}
                            onChange={(e) =>
                              updateLandRow(index, 'possessionAreaHectare', e.target.value)
                            }
                            className="w-full h-9 rounded-lg border border-[#07552B]/20 px-1.5 text-center text-xs tabular-nums bg-white focus:outline-none focus:ring-1 focus:ring-[#07552B]"
                          />
                        </td>
                        <td className="border border-[#07552B]/15 p-1">
                          <input
                            type="text"
                            inputMode="decimal"
                            aria-label={`नोंद ${row.serialNo} प्रत्यक्ष ताब्यातील क्षेत्र आर`}
                            placeholder="00"
                            maxLength={10}
                            value={row.possessionAreaAre}
                            onChange={(e) =>
                              updateLandRow(index, 'possessionAreaAre', e.target.value)
                            }
                            className="w-full h-9 rounded-lg border border-[#07552B]/20 px-1.5 text-center text-xs tabular-nums bg-white focus:outline-none focus:ring-1 focus:ring-[#07552B]"
                          />
                        </td>
                        <td className="border border-[#07552B]/15 p-1">
                          <input
                            type="text"
                            aria-label={`नोंद ${row.serialNo} पिकाचे नाव`}
                            placeholder="उदा. ऊस, कापूस"
                            maxLength={80}
                            value={row.cropName}
                            onChange={(e) => updateLandRow(index, 'cropName', e.target.value)}
                            className="w-full h-9 rounded-lg border border-[#07552B]/20 px-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#07552B]"
                          />
                        </td>
                        <td className="border border-[#07552B]/15 p-1">
                          <input
                            type="text"
                            inputMode="decimal"
                            aria-label={`नोंद ${row.serialNo} पाणी मागणी क्षेत्र हेक्टर`}
                            placeholder="0"
                            maxLength={10}
                            value={row.demandAreaHectare}
                            onChange={(e) =>
                              updateLandRow(index, 'demandAreaHectare', e.target.value)
                            }
                            className="w-full h-9 rounded-lg border border-[#07552B]/20 px-1.5 text-center text-xs tabular-nums bg-white focus:outline-none focus:ring-1 focus:ring-[#07552B]"
                          />
                        </td>
                        <td className="border border-[#07552B]/15 p-1">
                          <input
                            type="text"
                            inputMode="decimal"
                            aria-label={`नोंद ${row.serialNo} पाणी मागणी क्षेत्र आर`}
                            placeholder="00"
                            maxLength={10}
                            value={row.demandAreaAre}
                            onChange={(e) =>
                              updateLandRow(index, 'demandAreaAre', e.target.value)
                            }
                            className="w-full h-9 rounded-lg border border-[#07552B]/20 px-1.5 text-center text-xs tabular-nums bg-white focus:outline-none focus:ring-1 focus:ring-[#07552B]"
                          />
                        </td>
                        <td className="border border-[#07552B]/15 p-1 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(index)}
                            aria-label={`नोंद ${row.serialNo} हटवा`}
                            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#E02020] hover:bg-red-50 active:scale-95 transition-all cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-3">
                <button
                  type="button"
                  onClick={handleAddRow}
                  disabled={form.landRecords.length >= 25}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EAF5E5] hover:bg-[#d8ecd0] text-[#063D22] border border-[#07552B]/25 text-sm font-bold transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>आणखी नोंद जोडा</span>
                </button>
              </div>
            </div>

            {/* Mandatory Privacy & Aadhaar Consent Checkbox */}
            <div
              className={`rounded-xl border p-3.5 ${
                errors.consentAccepted
                  ? 'border-[#E02020] bg-red-50/60'
                  : 'border-[#07552B]/20 bg-[#FAF8EF]'
              }`}
            >
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  id="privacy-consent"
                  type="checkbox"
                  checked={form.consentAccepted}
                  onChange={(e) => updateField('consentAccepted', e.target.checked)}
                  className="mt-1 w-5 h-5 rounded accent-[#07552B] shrink-0 cursor-pointer"
                />
                <span className="text-xs sm:text-sm text-[#202820] leading-relaxed">
                  <strong className="text-[#063D22] inline-flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4 text-[#07552B] inline" aria-hidden="true" />
                    गोपनीयता व आधार संमती:
                  </strong>{' '}
                  माझा आधार क्रमांक व जन्म दिनांक केवळ स्वामी विवेकानंद पाणी वापर संस्थेच्या अधिकृत पाणी मागणी अर्जासाठी व कार्यालयीन पडताळणीसाठी एनक्रिप्टेड स्वरूपात जतन करण्यास माझी संमती आहे.
                </span>
              </label>
              {errors.consentAccepted && (
                <p className="mt-1.5 text-xs font-semibold text-[#E02020]">
                  {errors.consentAccepted}
                </p>
              )}
            </div>

            {/* Error Banner */}
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-[#E02020]/35 px-4 py-3 text-sm text-[#b91c1c] font-semibold"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            {/* WhatsApp Cloud API Delivery Feedback Banner */}
            {whatsappFeedback && (
              <div
                role="status"
                className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold ${
                  whatsappFeedback.type === 'success'
                    ? 'bg-[#EAF5E5] border-[#238B45]/45 text-[#063D22]'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}
              >
                {whatsappFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#238B45]" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                )}
                <span>{whatsappFeedback.text}</span>
              </div>
            )}

            {/* Three Requested Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <button
                type="submit"
                disabled={isSubmitting || sendingWhatsApp}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-[#07552B] hover:bg-[#063D22] hover:shadow-md active:scale-[0.98] text-white text-sm font-bold shadow-xs transition-all duration-200 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <FileDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>PDF डाउनलोड करा</span>
              </button>

              <button
                type="button"
                disabled={isSubmitting || sendingWhatsApp}
                onClick={() => void handleShareWhatsApp()}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-[#238B45] hover:bg-[#1c7338] hover:shadow-md active:scale-[0.98] text-white text-sm font-bold shadow-xs transition-all duration-200 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {sendingWhatsApp ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>अर्ज WhatsApp वर पाठवा</span>
              </button>

              <button
                type="button"
                disabled={isSubmitting || sendingWhatsApp}
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-[#FAF8EF] hover:bg-[#EAF5E5] active:scale-[0.98] text-[#063D22] border border-[#07552B]/25 text-sm font-bold transition-all duration-200 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>फॉर्म Reset करा</span>
              </button>
            </div>
        </form>
      </div>

      {/* Transparent WhatsApp PDF Sharing Modal */}
      <WhatsAppShareModal
        isOpen={waModalOpen}
        onClose={() => setWaModalOpen(false)}
        applicationNumber={savedSubmission?.applicationNumber || ''}
        applicantName={fullNameForWa}
        whatsappNumber={settings.whatsappNumber}
        message={waMessage}
        pdfFile={savedSubmission?.pdfFile || null}
        nativeShareAttempted={nativeShareAttempted}
        apiReason={waApiReason}
        onRedownloadPdf={() => {
          if (savedSubmission?.pdfBlob) {
            triggerBrowserPdfDownload(
              savedSubmission.pdfBlob,
              savedSubmission.applicationNumber
            );
          }
        }}
        onRetryNativeShare={async () => {
          if (!savedSubmission?.pdfFile) return;
          try {
            await navigator.share({
              title: `पाणी मागणी अर्ज - ${savedSubmission.applicationNumber}`,
              text: waMessage,
              files: [savedSubmission.pdfFile],
            });
          } catch {
            // Cancelled or unsupported
          }
        }}
      />
    </section>
  );
}
