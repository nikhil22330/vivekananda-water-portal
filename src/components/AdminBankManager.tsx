import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileImage,
  Landmark,
  Loader2,
  Save,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { PanVisibilityMode, PublicBankDetails } from '../types/application';
import { adminSaveBankDetails, adminUploadBankDocuments } from '../services/portalApi';

interface AdminBankManagerProps {
  token: string;
  bankDetails: PublicBankDetails;
  onBankUpdated: (next: PublicBankDetails) => void;
}

export function AdminBankManager({
  token,
  bankDetails,
  onBankUpdated,
}: AdminBankManagerProps) {
  const [accountHolderName, setAccountHolderName] = useState(bankDetails.accountHolderName);
  const [accountNumber, setAccountNumber] = useState(bankDetails.accountNumber);
  const [ifscCode, setIfscCode] = useState(bankDetails.ifscCode);
  const [bankName, setBankName] = useState(bankDetails.bankName);
  const [branchName, setBranchName] = useState(bankDetails.branchName);
  const [showBankSection, setShowBankSection] = useState(bankDetails.showBankSection);
  const [panVisibility, setPanVisibility] = useState<PanVisibilityMode>(bankDetails.panVisibility);
  const [showTransferDocument, setShowTransferDocument] = useState(bankDetails.showTransferDocument);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [panFile, setPanFile] = useState<File | null>(null);
  const [transferFile, setTransferFile] = useState<File | null>(null);

  useEffect(() => {
    setAccountHolderName(bankDetails.accountHolderName);
    setAccountNumber(bankDetails.accountNumber);
    setIfscCode(bankDetails.ifscCode);
    setBankName(bankDetails.bankName);
    setBranchName(bankDetails.branchName);
    setShowBankSection(bankDetails.showBankSection);
    setPanVisibility(bankDetails.panVisibility);
    setShowTransferDocument(bankDetails.showTransferDocument);
  }, [bankDetails]);

  const handleSaveDetails = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const updated = await adminSaveBankDetails(token, {
        accountHolderName,
        accountNumber,
        ifscCode: ifscCode.toUpperCase(),
        bankName,
        branchName,
        showBankSection,
        panVisibility,
        showTransferDocument,
      });
      onBankUpdated(updated);
      setStatusMsg('बँक खाते तपशील व दस्तऐवज सुरक्षा सेटिंग्ज यशस्वीरित्या जतन झाल्या आहेत.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'बँक तपशील जतन करताना त्रुटी आली.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDocuments = async (e: FormEvent) => {
    e.preventDefault();
    if (!panFile && !transferFile) {
      setErrorMsg('कृपया अपलोड करण्यासाठी किमान एक दस्तऐवज प्रतिमा निवडा.');
      return;
    }
    setUploading(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const fd = new FormData();
      if (panFile) fd.append('panDocument', panFile);
      if (transferFile) fd.append('transferDocument', transferFile);
      const updated = await adminUploadBankDocuments(token, fd);
      onBankUpdated(updated);
      setPanFile(null);
      setTransferFile(null);
      setStatusMsg('अधिकृत दस्तऐवज प्रतिमा यशस्वीरित्या अद्यतनित केल्या आहेत.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'प्रतिमा अपलोड करताना त्रुटी आली.');
    } finally {
      setUploading(false);
    }
  };

  const onFilePick = (setter: (f: File | null) => void) => (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setter(file);
  };

  return (
    <div className="space-y-6">
      {/* Bank Account & Visibility Settings Form */}
      <form
        onSubmit={handleSaveDetails}
        className="bg-white rounded-2xl border border-[#07552B]/15 p-5 sm:p-7 shadow-xs space-y-6"
      >
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF5E5] text-[#07552B] flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#063D22]">
              बँक खाते तपशील व कागदपत्रे सुरक्षा व्यवस्थापन
            </h2>
            <p className="text-xs sm:text-sm text-[#202820]/70 mt-0.5">
              येथे केलेले बदल थेट डेटाबेसमध्ये जतन होतात आणि सार्वजनिक वेबसाइटवर त्वरित दिसतात.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="admin-bank-holder" className="block text-sm font-bold text-[#063D22] mb-1">
              खातेदाराचे नाव (Account Holder Name) *
            </label>
            <input
              id="admin-bank-holder"
              type="text"
              required
              value={accountHolderName}
              onChange={(e) => setAccountHolderName(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div>
            <label htmlFor="admin-bank-number" className="block text-sm font-bold text-[#063D22] mb-1">
              बँक खाते क्रमांक (Account Number) *
            </label>
            <input
              id="admin-bank-number"
              type="text"
              required
              inputMode="numeric"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div>
            <label htmlFor="admin-bank-ifsc" className="block text-sm font-bold text-[#063D22] mb-1">
              IFSC कोड *
            </label>
            <input
              id="admin-bank-ifsc"
              type="text"
              required
              value={ifscCode}
              onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm uppercase tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div>
            <label htmlFor="admin-bank-name" className="block text-sm font-bold text-[#063D22] mb-1">
              बँकेचे नाव (ऐच्छिक)
            </label>
            <input
              id="admin-bank-name"
              type="text"
              placeholder="ऐच्छिक"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div>
            <label htmlFor="admin-bank-branch" className="block text-sm font-bold text-[#063D22] mb-1">
              शाखेचे नाव (ऐच्छिक)
            </label>
            <input
              id="admin-bank-branch"
              type="text"
              placeholder="ऐच्छिक"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>
        </div>

        {/* PAN Visibility & Privacy Controls */}
        <div className="rounded-2xl bg-[#FAF8EF] border border-[#07552B]/15 p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#063D22]">
            <ShieldCheck className="w-4 h-4 text-[#238B45]" aria-hidden="true" />
            <span>PAN कार्ड व दस्तऐवज सार्वजनिक प्रदर्शन नियंत्रण</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                value: 'masked' as PanVisibilityMode,
                title: 'सुरक्षित मास्क (शिफारस केलेले)',
                desc: 'PAN क्रमांक व QR कोड सर्व्हरवर मास्क करून सुरक्षित प्रत दाखवा.',
                icon: ShieldCheck,
              },
              {
                value: 'hidden' as PanVisibilityMode,
                title: 'सार्वजनिकरीत्या लपवा',
                desc: 'वेबसाइटवर PAN कार्ड प्रतिमा दाखवू नका.',
                icon: EyeOff,
              },
              {
                value: 'full' as PanVisibilityMode,
                title: 'पूर्ण प्रतिमा दाखवा',
                desc: 'मूळ PAN कार्ड प्रत सार्वजनिकरीत्या दाखवा (केवळ आवश्यक असल्यास).',
                icon: Eye,
              },
            ].map((opt) => {
              const Icon = opt.icon;
              const selected = panVisibility === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPanVisibility(opt.value)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#EAF5E5] border-[#07552B] ring-1 ring-[#07552B]'
                      : 'bg-white border-[#07552B]/15 hover:border-[#07552B]/40'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-[#063D22]">
                    <Icon className="w-4 h-4 text-[#07552B] shrink-0" aria-hidden="true" />
                    <span>{opt.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#202820]/75 leading-relaxed">{opt.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#063D22] cursor-pointer">
              <input
                type="checkbox"
                checked={showBankSection}
                onChange={(e) => setShowBankSection(e.target.checked)}
                className="w-4 h-4 accent-[#07552B]"
              />
              <span>वेबसाइटवर बँक खाते विभाग दाखवा</span>
            </label>
            <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#063D22] cursor-pointer">
              <input
                type="checkbox"
                checked={showTransferDocument}
                onChange={(e) => setShowTransferDocument(e.target.checked)}
                className="w-4 h-4 accent-[#07552B]"
              />
              <span>हस्तांतरणनामा परीशिष्टे दस्तऐवज दाखवा</span>
            </label>
          </div>
        </div>

        {statusMsg && (
          <div className="rounded-xl bg-[#EAF5E5] border border-[#07552B]/25 px-4 py-3 text-sm font-semibold text-[#063D22] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#238B45] shrink-0" aria-hidden="true" />
            <span>{statusMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-800">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>बँक तपशील व सुरक्षा सेटिंग्ज जतन करा</span>
        </button>
      </form>

      {/* Replace / Upload Official Document Images */}
      <form
        onSubmit={handleUploadDocuments}
        className="bg-white rounded-2xl border border-[#07552B]/15 p-5 sm:p-7 shadow-xs space-y-5"
      >
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF5E5] text-[#07552B] flex items-center justify-center shrink-0">
            <FileImage className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-[#063D22]">
              अधिकृत दस्तऐवज प्रतिमा बदला / अपलोड करा
            </h3>
            <p className="text-xs sm:text-sm text-[#202820]/70 mt-0.5">
              नवीन PAN कार्ड अपलोड केल्यास सर्व्हर आपोआप सुरक्षित मास्क प्रत तयार करेल (JPG/PNG/WebP, कमाल 5MB).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[#07552B]/15 p-4 bg-[#FAF8EF]/60 space-y-3">
            <label htmlFor="admin-upload-pan" className="block text-sm font-bold text-[#063D22]">
              नवीन संस्थेचे PAN कार्ड प्रतिमा
            </label>
            <input
              id="admin-upload-pan"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onFilePick(setPanFile)}
              className="block w-full text-xs text-[#202820] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#EAF5E5] file:text-[#063D22] hover:file:bg-[#d8ecd0]"
            />
            {bankDetails.panPublicImageUrl && (
              <div className="mt-2 rounded-lg overflow-hidden border border-[#07552B]/15 bg-white p-2">
                <p className="text-[11px] font-semibold text-[#202820]/70 mb-1.5">सध्याची सार्वजनिक प्रत:</p>
                <img
                  src={bankDetails.panPublicImageUrl}
                  alt="सध्याचे PAN कार्ड प्रिव्ह्यू"
                  className="max-h-36 mx-auto object-contain rounded"
                />
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#07552B]/15 p-4 bg-[#FAF8EF]/60 space-y-3">
            <label htmlFor="admin-upload-transfer" className="block text-sm font-bold text-[#063D22]">
              नवीन हस्तांतरणनामा परीशिष्टे प्रतिमा
            </label>
            <input
              id="admin-upload-transfer"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onFilePick(setTransferFile)}
              className="block w-full text-xs text-[#202820] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#EAF5E5] file:text-[#063D22] hover:file:bg-[#d8ecd0]"
            />
            {bankDetails.transferDocumentUrl && (
              <div className="mt-2 rounded-lg overflow-hidden border border-[#07552B]/15 bg-white p-2">
                <p className="text-[11px] font-semibold text-[#202820]/70 mb-1.5">सध्याचा दस्तऐवज:</p>
                <img
                  src={bankDetails.transferDocumentUrl}
                  alt="सध्याचा हस्तांतरणनामा प्रिव्ह्यू"
                  className="max-h-36 mx-auto object-contain rounded"
                />
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={uploading || (!panFile && !transferFile)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          <span>निवडलेले दस्तऐवज अपलोड करा</span>
        </button>
      </form>
    </div>
  );
}
