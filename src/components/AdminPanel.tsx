import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Code2,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  Film,
  Filter,
  KeyRound,
  Landmark,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Printer,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  User,
  UserRound,
  X,
  XCircle,
} from 'lucide-react';
import {
  adminChangePassword,
  adminDecryptSensitive,
  adminDeleteApplication,
  adminFetchApplications,
  adminFetchWhatsAppDeliveries,
  adminLogin,
  adminLogout,
  adminSaveSettings,
  adminUpdateApplication,
  AdminWhatsAppStatusResponse,
} from '../services/portalApi';
import {
  AdminSessionState,
  ApplicationStatus,
  FounderInstitutionProfile,
  InstitutionSettings,
  InstitutionVideo,
  PublicBankDetails,
  RotationSchedule,
  SeasonType,
  StoredApplicationRecord,
} from '../types/application';
import {
  formatAadhaarDisplay,
  formatIsoToDDMMYYYY,
  getTodayIsoDate,
  toMarathiDigits,
} from '../utils/applicationLogic';
import { AnimatePresence, motion } from 'motion/react';
import { AdminBankManager } from './AdminBankManager';
import { AdminFounderManager } from './AdminFounderManager';
import { AdminRotationManager } from './AdminRotationManager';
import { AdminVideoManager } from './AdminVideoManager';
import { MODAL_BACKDROP_MOTION, MODAL_PANEL_MOTION } from './MotionPrimitives';
import { OfficialDocumentPreview } from './OfficialDocumentPreview';

interface AdminPanelProps {
  session: AdminSessionState | null;
  onSessionChanged: (next: AdminSessionState | null) => void;
  settings: InstitutionSettings;
  onSettingsUpdated: (next: InstitutionSettings) => void;
  rotationSchedule: RotationSchedule;
  onRotationUpdated: (next: RotationSchedule) => void;
  onPublicVideosChanged: (visibleVideos: InstitutionVideo[]) => void;
  bankDetails: PublicBankDetails;
  onBankUpdated: (next: PublicBankDetails) => void;
  founderProfile: FounderInstitutionProfile;
  onFounderUpdated: (next: FounderInstitutionProfile) => void;
}

type AdminTab = 'applications' | 'rotation' | 'bank' | 'founder' | 'videos' | 'settings' | 'phpkit';

const STATUS_LABELS: Record<ApplicationStatus, { label: string; className: string }> = {
  pending: {
    label: 'प्रलंबित (Pending)',
    className: 'text-amber-800 bg-amber-50 border border-amber-300',
  },
  approved: {
    label: 'मंजूर (Approved)',
    className: 'text-[#063D22] bg-[#EAF5E5] border border-[#238B45]/40',
  },
  rejected: {
    label: 'नाकारलेले (Rejected)',
    className: 'text-red-800 bg-red-50 border border-red-300',
  },
};

export function AdminPanel({
  session,
  onSessionChanged,
  settings,
  onSettingsUpdated,
  rotationSchedule,
  onRotationUpdated,
  onPublicVideosChanged,
  bankDetails,
  onBankUpdated,
  founderProfile,
  onFounderUpdated,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('applications');

  // Login state (username + password, zero hardcoded credentials in client code)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Change password state (used both for mandatory initial gate and Settings tab)
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSuccess, setPwdSuccess] = useState<string | null>(null);

  // Applications list state
  const [applications, setApplications] = useState<StoredApplicationRecord[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [appsError, setAppsError] = useState<string | null>(null);

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterSeason, setFilterSeason] = useState<'all' | SeasonType>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | ApplicationStatus>('all');

  // Detail modal state
  const [selectedApp, setSelectedApp] = useState<StoredApplicationRecord | null>(null);
  const [decryptedPii, setDecryptedPii] = useState<{ aadhaar: string; dob: string } | null>(null);
  const [decrypting, setDecrypting] = useState(false);
  const [editStatus, setEditStatus] = useState<ApplicationStatus>('pending');
  const [editOfficeRemarks, setEditOfficeRemarks] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);
  const [downloadingPdfMode, setDownloadingPdfMode] = useState<'full' | 'receipt' | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<InstitutionSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  // WhatsApp Cloud API status & deliveries
  const [waStatusData, setWaStatusData] = useState<AdminWhatsAppStatusResponse | null>(null);
  const [loadingWaStatus, setLoadingWaStatus] = useState(false);

  // PHP/MySQL Deployment Kit state
  const [phpFiles, setPhpFiles] = useState<Array<{ name: string; content: string }>>([]);
  const [selectedPhpFile, setSelectedPhpFile] = useState<string>('');
  const [loadingKit, setLoadingKit] = useState(false);

  const isUnlocked = Boolean(session && !session.mustChangePassword);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const loadApplications = async (token: string) => {
    setLoadingApps(true);
    setAppsError(null);
    try {
      const list = await adminFetchApplications(token);
      setApplications(list);
    } catch (err) {
      setAppsError(
        err instanceof Error ? err.message : 'अर्जांची यादी लोड करताना अडचण आली.'
      );
    } finally {
      setLoadingApps(false);
    }
  };

  const loadWhatsAppStatus = async (token: string) => {
    setLoadingWaStatus(true);
    try {
      const data = await adminFetchWhatsAppDeliveries(token);
      setWaStatusData(data);
    } catch {
      // Handled silently if unavailable
    } finally {
      setLoadingWaStatus(false);
    }
  };

  useEffect(() => {
    if (isUnlocked && session) {
      void loadApplications(session.token);
      void loadWhatsAppStatus(session.token);
    }
  }, [isUnlocked, session?.token]);

  useEffect(() => {
    if (isUnlocked && activeTab === 'phpkit' && phpFiles.length === 0) {
      setLoadingKit(true);
      fetch('/api/php-kit/files')
        .then((r) => r.json())
        .then((data: { files?: Array<{ name: string; content: string }> }) => {
          const list = data.files || [];
          setPhpFiles(list);
          if (list.length > 0) setSelectedPhpFile(list[0].name);
        })
        .catch(() => {})
        .finally(() => setLoadingKit(false));
    }
  }, [isUnlocked, activeTab, phpFiles.length]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!username.trim() || !password) {
      setLoginError('कृपया वापरकर्ता नाव आणि पासवर्ड दोन्ही प्रविष्ट करा.');
      return;
    }

    setSigningIn(true);
    try {
      const nextSession = await adminLogin(username.trim(), password);
      onSessionChanged(nextSession);
      setPassword('');
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdError(null);
      setPwdSuccess(null);
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'अवैध वापरकर्ता नाव किंवा पासवर्ड.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setPwdError(null);
    setPwdSuccess(null);

    if (!currentPwd || !newPwd || !confirmPwd) {
      setPwdError('कृपया सर्व पासवर्ड रकाने भरा.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError('नवीन पासवर्ड आणि पुष्टी पासवर्ड जुळत नाहीत.');
      return;
    }
    if (newPwd.length < 8 || !/[A-Za-z]/.test(newPwd) || !/[0-9]/.test(newPwd)) {
      setPwdError('नवीन पासवर्ड किमान ८ अक्षरांचा असावा व त्यात इंग्रजी अक्षरे आणि अंक दोन्ही असावेत.');
      return;
    }

    setChangingPwd(true);
    try {
      const updatedSession = await adminChangePassword(session.token, currentPwd, newPwd);
      onSessionChanged(updatedSession);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdSuccess('पासवर्ड यशस्वीरीत्या बदलला गेला आहे.');
    } catch (err) {
      setPwdError(
        err instanceof Error ? err.message : 'पासवर्ड बदलताना तांत्रिक अडचण आली.'
      );
    } finally {
      setChangingPwd(false);
    }
  };

  const handleSignOut = async () => {
    if (session?.token) {
      await adminLogout(session.token);
    }
    onSessionChanged(null);
    setApplications([]);
    setSelectedApp(null);
    setWaStatusData(null);
    setUsername('');
    setPassword('');
    setLoginError(null);
  };

  const openApplicationDetail = async (app: StoredApplicationRecord) => {
    if (!session) return;
    setSelectedApp(app);
    setEditStatus(app.status);
    setEditOfficeRemarks(app.officeRemarks);
    setReviewMessage(null);
    setDecryptedPii(null);
    setShowPrintPreview(false);
    setDecrypting(true);
    try {
      const res = await adminDecryptSensitive(session.token, app.aadhaarEncrypted, app.dobEncrypted);
      setDecryptedPii(res);
    } catch {
      setDecryptedPii({ aadhaar: '', dob: '' });
    } finally {
      setDecrypting(false);
    }
  };

  const handleSaveReview = async () => {
    if (!selectedApp || !session) return;
    setSavingReview(true);
    setReviewMessage(null);
    try {
      const updated = await adminUpdateApplication(
        session.token,
        selectedApp.id,
        editStatus,
        editOfficeRemarks
      );
      setApplications((prev) =>
        prev.map((item) => (item.id === selectedApp.id ? updated : item))
      );
      setSelectedApp(updated);
      setReviewMessage('अर्जाची स्थिती व कार्यालयीन शेरा यशस्वीरीत्या जतन झाला.');
    } catch {
      setReviewMessage('स्थिती जतन करताना अडचण आली.');
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteApplication = async (app: StoredApplicationRecord) => {
    if (!session) return;
    try {
      await adminDeleteApplication(session.token, app.id);
      setApplications((prev) => prev.filter((item) => item.id !== app.id));
      if (selectedApp?.id === app.id) {
        setSelectedApp(null);
      }
    } catch {
      setAppsError('अर्ज हटवताना अडचण आली.');
    }
  };

  const handleDownloadAdminPdf = async (
    app: StoredApplicationRecord,
    mode: 'full' | 'receipt'
  ) => {
    if (!session) return;
    setDownloadingPdfMode(mode);
    try {
      const pii =
        selectedApp?.id === app.id && decryptedPii
          ? decryptedPii
          : await adminDecryptSensitive(session.token, app.aadhaarEncrypted, app.dobEncrypted);

      const resp = await fetch('/api/pdf/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          applicationNumber: app.applicationNumber,
          salutation: app.salutation,
          applicantName: app.applicantName,
          villageAddress: app.villageAddress,
          mobile: app.mobile,
          memberNumber: app.memberNumber,
          distributionNumber: app.distributionNumber,
          outletNumber: app.outletNumber,
          dob: pii.dob || '',
          aadhaar: pii.aadhaar || app.aadhaarMasked,
          applicationDate: app.applicationDate,
          season: app.season,
          memberStatus: app.memberStatus,
          landRecords: app.landRecords,
          applicantRemarks: app.applicantRemarks,
          officeRemarks: app.officeRemarks,
          receipt: {
            applicationNumber: app.applicationNumber,
            applicantName: `${app.salutation} ${app.applicantName}`,
            distributionNumber: app.distributionNumber,
            applicationDate: app.applicationDate,
            season: app.season,
            seasonYear: app.seasonYear,
            demandArea: app.totalDemandArea,
            gatNumbers: app.gatNumbersSummary,
            remarks: app.officeRemarks || '',
          },
          settings: {
            ...settings,
            fixedPrintedDate: app.fixedPrintedDate || settings.fixedPrintedDate,
            seasonYear: app.seasonYear || settings.seasonYear,
          },
        }),
      });
      if (!resp.ok) throw new Error('PDF download failed');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${app.applicationNumber}${mode === 'receipt' ? '-receipt' : ''}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } finally {
      setDownloadingPdfMode(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setSavingSettings(true);
    setSettingsSavedMsg(null);
    try {
      const saved = await adminSaveSettings(session.token, settingsDraft);
      onSettingsUpdated(saved);
      setSettingsSavedMsg('संस्थेच्या सेटिंग्ज यशस्वीरीत्या अद्यतनित केल्या गेल्या.');
    } catch (err) {
      setSettingsSavedMsg(
        err instanceof Error ? err.message : 'सेटिंग्ज जतन करताना अडचण आली.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const downloadTextFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const todayIso = getTodayIsoDate();

  const stats = useMemo(() => {
    return {
      total: applications.length,
      today: applications.filter((a) => a.submittedIsoDate === todayIso).length,
      pending: applications.filter((a) => a.status === 'pending').length,
      approved: applications.filter((a) => a.status === 'approved').length,
      rejected: applications.filter((a) => a.status === 'rejected').length,
    };
  }, [applications, todayIso]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (filterSeason !== 'all' && app.season !== filterSeason) return false;
      if (filterStatus !== 'all' && app.status !== filterStatus) return false;
      if (filterDate && app.submittedIsoDate !== filterDate) return false;
      if (q) {
        const hay = `${app.applicationNumber} ${app.applicantName} ${app.mobile} ${app.villageAddress}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [applications, searchQuery, filterSeason, filterStatus, filterDate]);

  // --- Gate 1: Unauthenticated Username/Password Admin Login Screen ---
  if (!session) {
    return (
      <section className="min-h-[75vh] bg-[#FAF8EF] flex items-center justify-center px-4 py-12">
        <form
          onSubmit={handleLoginSubmit}
          className="max-w-md w-full bg-white rounded-2xl border border-[#07552B]/20 shadow-sm p-8 space-y-5"
        >
          <div className="text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EAF5E5] text-[#07552B] flex items-center justify-center">
              <Lock className="w-7 h-7" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold text-[#063D22]">
              कार्यालयीन Admin Login
            </h1>
            <p className="mt-1.5 text-sm text-[#202820]/75 leading-relaxed">
              स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी — अधिकृत कार्यालयीन प्रशासकासाठी सुरक्षित प्रवेश.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="admin-username"
                className="block text-sm font-bold text-[#202820] mb-1.5"
              >
                वापरकर्ता नाव (Username)
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#202820]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-username"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="प्रशासक वापरकर्ता नाव प्रविष्ट करा"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#07552B]/25 text-sm sm:text-base bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-bold text-[#202820] mb-1.5"
              >
                पासवर्ड (Password)
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#202820]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="पासवर्ड प्रविष्ट करा"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 pl-10 pr-11 rounded-xl border border-[#07552B]/25 text-sm sm:text-base bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'पासवर्ड लपवा' : 'पासवर्ड दाखवा'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#202820]/65 hover:bg-[#FAF8EF] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {loginError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-red-800"
            >
              {loginError}
            </div>
          )}

          <button
            type="submit"
            disabled={signingIn}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-base font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
          >
            {signingIn ? (
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            )}
            <span>सुरक्षित लॉगिन करा</span>
          </button>

          <p className="text-xs text-center text-[#202820]/65 leading-relaxed">
            सर्व प्रशासकीय सत्रे सर्व्हरवर सुरक्षितपणे प्रमाणित केली जातात. पहिल्या लॉगिननंतर पासवर्ड बदलणे बंधनकारक आहे.
          </p>
        </form>
      </section>
    );
  }

  // --- Gate 2: Mandatory First-Login Password Change Gate ---
  if (session.mustChangePassword) {
    return (
      <section className="min-h-[75vh] bg-[#FAF8EF] flex items-center justify-center px-4 py-12">
        <form
          onSubmit={handleChangePasswordSubmit}
          className="max-w-md w-full bg-white rounded-2xl border border-amber-300 shadow-sm p-8 space-y-5"
        >
          <div className="text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 text-amber-800 flex items-center justify-center">
              <KeyRound className="w-7 h-7" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-xl sm:text-2xl font-extrabold text-[#063D22]">
              पहिल्या लॉगिननंतर पासवर्ड बदलणे आवश्यक
            </h1>
            <p className="mt-1.5 text-sm text-[#202820]/75 leading-relaxed">
              सुरक्षिततेसाठी <strong>{session.username}</strong> या खात्याचा प्रारंभिक पासवर्ड बदलून नवीन मजबूत पासवर्ड सेट करा.
            </p>
          </div>

          <div className="space-y-3.5">
            <div>
              <label htmlFor="force-cur-pwd" className="block text-sm font-bold text-[#202820] mb-1">
                सध्याचा पासवर्ड
              </label>
              <input
                id="force-cur-pwd"
                type="password"
                required
                autoComplete="current-password"
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
              />
            </div>

            <div>
              <label htmlFor="force-new-pwd" className="block text-sm font-bold text-[#202820] mb-1">
                नवीन पासवर्ड (किमान ८ अक्षरे + अंक)
              </label>
              <input
                id="force-new-pwd"
                type="password"
                required
                autoComplete="new-password"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
              />
            </div>

            <div>
              <label htmlFor="force-confirm-pwd" className="block text-sm font-bold text-[#202820] mb-1">
                नवीन पासवर्ड पुष्टी करा
              </label>
              <input
                id="force-confirm-pwd"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
              />
            </div>
          </div>

          {pwdError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-red-800"
            >
              {pwdError}
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <button
              type="submit"
              disabled={changingPwd}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {changingPwd ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>नवीन पासवर्ड जतन करून पुढे जा</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF8EF] hover:bg-red-50 text-[#991B1B] text-sm font-bold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>लॉगआउट करा</span>
            </button>
          </div>
        </form>
      </section>
    );
  }

  // --- Authorized & Unlocked Admin Dashboard ---
  return (
    <section className="min-h-[85vh] bg-[#FAF8EF] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Bar */}
        <div className="bg-white rounded-2xl border border-[#07552B]/15 p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#063D22]">
              कार्यालयीन Admin Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-[#202820]/70 mt-0.5">
              प्रशासक: <span className="font-semibold text-[#07552B] tabular-nums">{session.username}</span> · कार्यालयीन स्वाक्षरी कागदावर प्रत्यक्ष मुद्रित अर्जावरच करावी.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                void loadApplications(session.token);
                void loadWhatsAppStatus(session.token);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EAF5E5] hover:bg-[#d8ecd0] text-[#063D22] text-sm font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingApps ? 'animate-spin' : ''}`} />
              <span>रिफ्रेश</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-red-50 text-[#E02020] border border-red-200 text-sm font-bold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>लॉगआउट</span>
            </button>
          </div>
        </div>

        {/* 5 KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { label: 'एकूण अर्ज', sub: 'Total', value: stats.total, icon: FileText, tone: 'text-[#063D22] bg-[#EAF5E5]' },
            { label: 'आजचे अर्ज', sub: 'Today', value: stats.today, icon: Clock, tone: 'text-sky-800 bg-sky-50' },
            { label: 'प्रलंबित अर्ज', sub: 'Pending', value: stats.pending, icon: Filter, tone: 'text-amber-800 bg-amber-50' },
            { label: 'मंजूर अर्ज', sub: 'Approved', value: stats.approved, icon: CheckCircle2, tone: 'text-[#07552B] bg-[#EAF5E5]' },
            { label: 'नाकारलेले अर्ज', sub: 'Rejected', value: stats.rejected, icon: XCircle, tone: 'text-red-700 bg-red-50' },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.sub}
                className="bg-white rounded-2xl border border-[#07552B]/15 p-4 shadow-xs flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-bold text-[#202820]/70">{kpi.label}</p>
                  <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#063D22] tabular-nums">
                    {kpi.value}
                  </p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${kpi.tone}`}>
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#07552B]/15 pb-3">
          {[
            { id: 'applications' as AdminTab, label: `अर्ज व्यवस्थापन (${applications.length})`, icon: FileText },
            { id: 'rotation' as AdminTab, label: 'रोटेशन व्यवस्थापन', icon: CalendarClock },
            { id: 'bank' as AdminTab, label: 'बँक व कागदपत्रे', icon: Landmark },
            { id: 'founder' as AdminTab, label: 'संस्थापक व इतिहास', icon: UserRound },
            { id: 'videos' as AdminTab, label: 'व्हिडिओ व्यवस्थापन', icon: Film },
            { id: 'settings' as AdminTab, label: 'संस्था सेटिंग्ज व सुरक्षा', icon: Settings },
            { id: 'phpkit' as AdminTab, label: 'PHP / MySQL Deployment Kit', icon: Code2 },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#07552B] text-white shadow-xs'
                    : 'bg-white text-[#202820] border border-[#07552B]/15 hover:bg-[#EAF5E5]'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: APPLICATIONS MANAGEMENT */}
        {activeTab === 'applications' && (
          <div className="bg-white rounded-2xl border border-[#07552B]/15 p-4 sm:p-6 shadow-xs space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#202820]/50 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="अर्ज क्रमांक, नाव किंवा मोबाईल शोधा"
                  placeholder="अर्ज क्र. / नाव / मोबाईल शोधा..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-11 pl-9 pr-3 rounded-xl border border-[#07552B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#07552B]"
                />
              </div>

              <input
                type="date"
                aria-label="दिनांकानुसार फिल्टर"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#07552B]/20 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#07552B]"
              />

              <select
                aria-label="हंगामानुसार फिल्टर"
                value={filterSeason}
                onChange={(e) => setFilterSeason(e.target.value as 'all' | SeasonType)}
                className="w-full h-11 px-3 rounded-xl border border-[#07552B]/20 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#07552B]"
              >
                <option value="all">सर्व हंगाम</option>
                <option value="खरीप">खरीप</option>
                <option value="रब्बी">रब्बी</option>
                <option value="उन्हाळी">उन्हाळी</option>
              </select>

              <select
                aria-label="स्थितीनुसार फिल्टर"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'all' | ApplicationStatus)}
                className="w-full h-11 px-3 rounded-xl border border-[#07552B]/20 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#07552B]"
              >
                <option value="all">सर्व स्थिती</option>
                <option value="pending">प्रलंबित (Pending)</option>
                <option value="approved">मंजूर (Approved)</option>
                <option value="rejected">नाकारलेले (Rejected)</option>
              </select>
            </div>

            {appsError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
                {appsError}
              </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-[#07552B]/15">
              <table className="w-full min-w-[820px] text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#EAF5E5] text-[#063D22] font-bold">
                    <th className="px-3.5 py-3">अर्ज क्र.</th>
                    <th className="px-3.5 py-3">अर्जदार व गाव</th>
                    <th className="px-3.5 py-3">मोबाईल</th>
                    <th className="px-3.5 py-3">दिनांक / हंगाम</th>
                    <th className="px-3.5 py-3">मागणी क्षेत्र व गट नं.</th>
                    <th className="px-3.5 py-3">स्थिती</th>
                    <th className="px-3.5 py-3 text-right">कार्यवाही</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#07552B]/10">
                  {loadingApps ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-[#202820]/70">
                        <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
                        अर्ज लोड होत आहेत...
                      </td>
                    </tr>
                  ) : filteredApps.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-[#202820]/65">
                        अद्याप कोणताही पाणी मागणी अर्ज आढळला नाही. शेतकऱ्याने ऑनलाइन अर्ज भरल्यानंतर तो येथे त्वरित दिसेल.
                      </td>
                    </tr>
                  ) : (
                    filteredApps.map((app) => (
                      <tr key={app.id} className="hover:bg-[#FAF8EF]/70 transition-colors">
                        <td className="px-3.5 py-3 font-bold text-[#063D22] tabular-nums whitespace-nowrap">
                          {app.applicationNumber}
                        </td>
                        <td className="px-3.5 py-3">
                          <div className="font-bold text-[#202820]">
                            {app.salutation} {app.applicantName}
                          </div>
                          <div className="text-xs text-[#202820]/65">{app.villageAddress}</div>
                        </td>
                        <td className="px-3.5 py-3 tabular-nums font-medium">{app.mobile}</td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="tabular-nums font-semibold">{app.applicationDate}</div>
                          <div className="text-xs text-[#07552B] font-semibold">
                            {app.season} · वितरिका {app.distributionNumber}
                          </div>
                        </td>
                        <td className="px-3.5 py-3">
                          <div className="font-semibold tabular-nums">
                            {app.totalDemandArea || '—'}
                          </div>
                          <div className="text-xs text-[#202820]/65 truncate max-w-[180px]">
                            गट: {app.gatNumbersSummary || '—'}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold ${
                              STATUS_LABELS[app.status].className
                            }`}
                          >
                            {STATUS_LABELS[app.status].label}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void openApplicationDetail(app)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#07552B] hover:bg-[#063D22] text-white text-xs font-bold cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>तपशील</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`${app.applicationNumber} PDF डाउनलोड करा`}
                              onClick={() => void handleDownloadAdminPdf(app, 'full')}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#EAF5E5] hover:bg-[#d8ecd0] text-[#063D22] cursor-pointer"
                            >
                              <FileDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`${app.applicationNumber} हटवा`}
                              onClick={() => void handleDeleteApplication(app)}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 text-[#E02020] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: ROTATION MANAGEMENT */}
        {activeTab === 'rotation' && (
          <AdminRotationManager
            token={session.token}
            schedule={rotationSchedule}
            onScheduleUpdated={onRotationUpdated}
          />
        )}

        {/* TAB: BANK & OFFICIAL DOCUMENTS MANAGEMENT */}
        {activeTab === 'bank' && (
          <AdminBankManager
            token={session.token}
            bankDetails={bankDetails}
            onBankUpdated={onBankUpdated}
          />
        )}

        {/* TAB: FOUNDER & INSTITUTION HISTORY MANAGEMENT */}
        {activeTab === 'founder' && (
          <AdminFounderManager
            token={session.token}
            profile={founderProfile}
            onProfileUpdated={onFounderUpdated}
          />
        )}

        {/* TAB 3: VIDEO MANAGEMENT */}
        {activeTab === 'videos' && (
          <AdminVideoManager
            token={session.token}
            onPublicVideosChanged={onPublicVideosChanged}
          />
        )}

        {/* TAB 4: INSTITUTION SETTINGS + WHATSAPP CLOUD API + CHANGE PASSWORD */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Institution Settings Form */}
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-7 bg-white rounded-2xl border border-[#07552B]/15 p-6 shadow-xs space-y-5"
            >
              <div>
                <h2 className="text-lg font-extrabold text-[#063D22]">
                  संस्था व अर्ज सेटिंग्ज
                </h2>
                <p className="text-xs sm:text-sm text-[#202820]/70 mt-0.5">
                  येथे केलेले बदल अधिकृत ऑनलाइन अर्जावर व PDF नमुन्यावर त्वरित लागू होतात.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="set-fixed-date" className="block text-sm font-bold text-[#202820] mb-1">
                    निश्चित मुद्रित दिनांक (दि. :)
                  </label>
                  <input
                    id="set-fixed-date"
                    type="text"
                    required
                    value={settingsDraft.fixedPrintedDate}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, fixedPrintedDate: e.target.value }))
                    }
                    className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="set-season-year" className="block text-sm font-bold text-[#202820] mb-1">
                    हंगाम वर्ष (उदा. २०२५ / २०२६)
                  </label>
                  <input
                    id="set-season-year"
                    type="text"
                    required
                    value={settingsDraft.seasonYear}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, seasonYear: e.target.value }))
                    }
                    className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="set-dist-no" className="block text-sm font-bold text-[#202820] mb-1">
                    वितरिका क्र. (मुद्रित शीर्षक)
                  </label>
                  <input
                    id="set-dist-no"
                    type="text"
                    required
                    value={settingsDraft.distributionNumber}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, distributionNumber: e.target.value }))
                    }
                    className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="set-default-season" className="block text-sm font-bold text-[#202820] mb-1">
                    डिफॉल्ट हंगाम
                  </label>
                  <select
                    id="set-default-season"
                    value={settingsDraft.defaultSeason}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({
                        ...p,
                        defaultSeason: e.target.value as SeasonType,
                      }))
                    }
                    className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm font-semibold"
                  >
                    <option value="खरीप">खरीप</option>
                    <option value="रब्बी">रब्बी</option>
                    <option value="उन्हाळी">उन्हाळी</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="set-whatsapp" className="block text-sm font-bold text-[#202820] mb-1">
                    संस्थेचा WhatsApp क्रमांक
                  </label>
                  <input
                    id="set-whatsapp"
                    type="text"
                    required
                    value={settingsDraft.whatsappNumber}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, whatsappNumber: e.target.value }))
                    }
                    className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="set-prefix" className="block text-sm font-bold text-[#202820] mb-1">
                    अर्ज क्रमांक प्रीफिक्स
                  </label>
                  <input
                    id="set-prefix"
                    type="text"
                    required
                    value={settingsDraft.applicationPrefix}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, applicationPrefix: e.target.value }))
                    }
                    className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm uppercase"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="set-reg-line" className="block text-sm font-bold text-[#202820] mb-1">
                    नोंदणी क्रमांक ओळ (मुद्रित शीर्षक)
                  </label>
                  <input
                    id="set-reg-line"
                    type="text"
                    required
                    value={settingsDraft.registrationLine}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, registrationLine: e.target.value }))
                    }
                    className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="set-retention" className="block text-sm font-bold text-[#202820] mb-1">
                    डेटा जतन कालावधी (दिवस)
                  </label>
                  <input
                    id="set-retention"
                    type="number"
                    min={30}
                    max={3650}
                    value={settingsDraft.retentionDays}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({
                        ...p,
                        retentionDays: Number(e.target.value) || 365,
                      }))
                    }
                    className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm tabular-nums"
                  />
                </div>
              </div>

              {settingsSavedMsg && (
                <p className="text-sm font-bold text-[#07552B] bg-[#EAF5E5] rounded-xl px-4 py-2.5">
                  {settingsSavedMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>सेटिंग्ज जतन करा</span>
              </button>
            </form>

            {/* Right Column: WhatsApp Business Cloud API Status + Password Rotation */}
            <div className="lg:col-span-5 space-y-6">
              {/* WhatsApp Cloud API Configuration & Delivery Status */}
              <div className="bg-white rounded-2xl border border-[#07552B]/15 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#063D22] flex items-center gap-2">
                    <MessageCircle className="w-5 h-5 text-[#238B45]" />
                    <span>WhatsApp Business Cloud API</span>
                  </h2>
                  {loadingWaStatus && <Loader2 className="w-4 h-4 animate-spin text-[#07552B]" />}
                </div>

                {waStatusData?.configStatus.configured ? (
                  <div className="rounded-xl bg-[#EAF5E5] border border-[#238B45]/35 p-3.5 text-xs sm:text-sm text-[#063D22] space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#238B45]" />
                      स्वयंचलित PDF पाठवणी सक्रिय आहे
                    </p>
                    <p className="tabular-nums">
                      प्राप्तकर्ता: {waStatusData.configStatus.recipientNumber} · Graph API {waStatusData.configStatus.graphApiVersion}
                    </p>
                  </div>
                ) : (
                  <div
                    role="status"
                    className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-xs sm:text-sm text-amber-950 space-y-1.5"
                  >
                    <p className="font-bold flex items-center gap-1.5 text-amber-900">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      स्वयंचलित WhatsApp API क्रेडेन्शियल्स सेट नाहीत
                    </p>
                    <p className="leading-relaxed">
                      अर्जाची PDF फाइल थेट <strong className="tabular-nums">{settings.whatsappNumber}</strong> वर आपोआप पाठवण्यासाठी सर्व्हर Secrets मध्ये{' '}
                      <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded">WHATSAPP_CLOUD_API_TOKEN</code> आणि{' '}
                      <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded">WHATSAPP_PHONE_NUMBER_ID</code> सेट करा. तोपर्यंत शेतकऱ्यांना पारदर्शक मॅन्युअल WhatsApp शेअर पर्याय दिसेल.
                    </p>
                    <p className="text-[11px] text-amber-900/80">
                      Webhook Endpoint: <code className="font-mono">/api/whatsapp/webhook</code>
                    </p>
                  </div>
                )}

                {/* Recent WhatsApp Deliveries Table */}
                {waStatusData && waStatusData.deliveries.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-[#063D22]">
                      अलीकडील WhatsApp PDF पाठवणी नोंदी ({waStatusData.deliveries.length})
                    </h3>
                    <div className="max-h-48 overflow-y-auto rounded-xl border border-[#07552B]/15 divide-y divide-[#07552B]/10 text-xs">
                      {waStatusData.deliveries.slice(0, 10).map((d) => (
                        <div key={d.id} className="p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-[#063D22] tabular-nums truncate">
                              {d.applicationNumber} · {d.applicantName}
                            </p>
                            <p className="text-[11px] text-[#202820]/65 truncate">
                              {d.errorMessage || d.messageId || d.recipientNumber}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold shrink-0 ${
                              d.status === 'delivered' || d.status === 'read' || d.status === 'sent' || d.status === 'accepted'
                                ? 'bg-[#EAF5E5] text-[#063D22]'
                                : 'bg-red-50 text-red-800'
                            }`}
                          >
                            {d.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Change Admin Password Card */}
              <form
                onSubmit={handleChangePasswordSubmit}
                className="bg-white rounded-2xl border border-[#07552B]/15 p-6 shadow-xs space-y-4"
              >
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#063D22] flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-[#07552B]" />
                    <span>प्रशासक पासवर्ड बदला</span>
                  </h2>
                  <p className="text-xs text-[#202820]/70 mt-0.5">
                    किमान ८ अक्षरांचा मजबूत पासवर्ड (इंग्रजी अक्षरे व अंक) वापरा.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label htmlFor="settings-cur-pwd" className="block text-xs font-bold text-[#202820] mb-1">
                      सध्याचा पासवर्ड
                    </label>
                    <input
                      id="settings-cur-pwd"
                      type="password"
                      autoComplete="current-password"
                      value={currentPwd}
                      onChange={(e) => setCurrentPwd(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#07552B]/25 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="settings-new-pwd" className="block text-xs font-bold text-[#202820] mb-1">
                      नवीन पासवर्ड
                    </label>
                    <input
                      id="settings-new-pwd"
                      type="password"
                      autoComplete="new-password"
                      value={newPwd}
                      onChange={(e) => setNewPwd(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#07552B]/25 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="settings-confirm-pwd" className="block text-xs font-bold text-[#202820] mb-1">
                      नवीन पासवर्ड पुष्टी करा
                    </label>
                    <input
                      id="settings-confirm-pwd"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPwd}
                      onChange={(e) => setConfirmPwd(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#07552B]/25 px-3 text-sm"
                    />
                  </div>
                </div>

                {pwdError && (
                  <p role="alert" className="text-xs font-bold text-red-800 bg-red-50 rounded-xl px-3.5 py-2">
                    {pwdError}
                  </p>
                )}
                {pwdSuccess && (
                  <p role="status" className="text-xs font-bold text-[#07552B] bg-[#EAF5E5] rounded-xl px-3.5 py-2">
                    {pwdSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={changingPwd}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {changingPwd ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>पासवर्ड अद्यतनित करा</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 5: PHP / MYSQL DEPLOYMENT KIT */}
        {activeTab === 'phpkit' && (
          <div className="bg-white rounded-2xl border border-[#07552B]/15 p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#063D22]">
                  PHP 8 + PDO + MySQL Production Deployment Kit
                </h2>
                <p className="text-xs sm:text-sm text-[#202820]/75 mt-0.5">
                  cPanel किंवा Apache/Nginx PHP/MySQL सर्व्हरवर स्वतंत्रपणे तैनात करण्यासाठी संपूर्ण SQL स्कीमा, PDO Prepared Statements, CSRF व AES-256-GCM कोड.
                </p>
              </div>
            </div>

            {loadingKit ? (
              <div className="py-8 text-center text-sm text-[#202820]/70">
                <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
                फाइल्स लोड होत आहेत...
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-3 space-y-1.5">
                  {phpFiles.map((file) => (
                    <button
                      key={file.name}
                      type="button"
                      onClick={() => setSelectedPhpFile(file.name)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        selectedPhpFile === file.name
                          ? 'bg-[#07552B] text-white'
                          : 'bg-[#FAF8EF] text-[#202820] hover:bg-[#EAF5E5]'
                      }`}
                    >
                      {file.name}
                    </button>
                  ))}
                </div>
                <div className="lg:col-span-9">
                  {phpFiles
                    .filter((f) => f.name === selectedPhpFile)
                    .map((file) => (
                      <div key={file.name} className="border border-[#07552B]/15 rounded-xl overflow-hidden">
                        <div className="bg-[#EAF5E5] px-4 py-2.5 flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-[#063D22]">
                            php-mysql-backend/{file.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => downloadTextFile(file.name, file.content)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#07552B] text-white text-xs font-bold hover:bg-[#063D22] cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>डाउनलोड</span>
                          </button>
                        </div>
                        <pre className="p-4 bg-[#1a221c] text-[#e8f5e9] text-xs font-mono overflow-x-auto max-h-[440px] leading-relaxed">
                          {file.content}
                        </pre>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* APPLICATION DETAIL & REVIEW MODAL */}
      <AnimatePresence>
        {selectedApp && (
          <motion.div
            key="admin-detail-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-modal-title"
            {...MODAL_BACKDROP_MOTION}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedApp(null);
            }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          >
            <motion.div
              key="admin-detail-panel"
              {...MODAL_PANEL_MOTION}
              className="bg-white rounded-2xl border border-[#07552B]/20 max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
            >
            <div className="sticky top-0 z-10 bg-white border-b border-[#07552B]/15 px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <h2 id="detail-modal-title" className="text-lg font-extrabold text-[#063D22] tabular-nums">
                  अर्ज तपशील · {selectedApp.applicationNumber}
                </h2>
                <p className="text-xs text-[#202820]/70">
                  {selectedApp.salutation} {selectedApp.applicantName} · {selectedApp.villageAddress}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                aria-label="तपशील बंद करा"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#202820]/70 hover:bg-[#FAF8EF] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={downloadingPdfMode !== null}
                  onClick={() => void handleDownloadAdminPdf(selectedApp, 'full')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {downloadingPdfMode === 'full' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileDown className="w-4 h-4" />
                  )}
                  <span>पूर्ण अर्ज + पोहोच PDF</span>
                </button>
                <button
                  type="button"
                  disabled={downloadingPdfMode !== null}
                  onClick={() => void handleDownloadAdminPdf(selectedApp, 'receipt')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#238B45] hover:bg-[#1c7338] text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {downloadingPdfMode === 'receipt' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                  <span>केवळ पोहोच PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPrintPreview(true);
                    setTimeout(() => window.print(), 200);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF8EF] hover:bg-[#EAF5E5] text-[#063D22] border border-[#07552B]/25 text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>प्रत्यक्ष स्वाक्षरीसाठी प्रिंट करा</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#FAF8EF] rounded-xl p-4 border border-[#07552B]/15 text-xs sm:text-sm">
                <div>
                  <span className="text-[#202820]/60 block text-xs">मोबाईल</span>
                  <strong className="tabular-nums">{selectedApp.mobile}</strong>
                </div>
                <div>
                  <span className="text-[#202820]/60 block text-xs">सभासद क्र. / स्थिती</span>
                  <strong>
                    {selectedApp.memberNumber || '—'} ({selectedApp.memberStatus})
                  </strong>
                </div>
                <div>
                  <span className="text-[#202820]/60 block text-xs">वितरिका / आउटलेट</span>
                  <strong className="tabular-nums">
                    {selectedApp.distributionNumber} / {selectedApp.outletNumber || '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-[#202820]/60 block text-xs">दिनांक / हंगाम</span>
                  <strong className="tabular-nums">
                    {selectedApp.applicationDate} ({selectedApp.season})
                  </strong>
                </div>
                <div>
                  <span className="text-[#202820]/60 block text-xs">जन्म दि. (अधिकृत प्रवेश)</span>
                  <strong className="tabular-nums">
                    {decrypting
                      ? 'डिक्रिप्ट होत आहे...'
                      : decryptedPii?.dob
                      ? formatIsoToDDMMYYYY(decryptedPii.dob)
                      : 'एनक्रिप्टेड'}
                  </strong>
                </div>
                <div>
                  <span className="text-[#202820]/60 block text-xs">आधार क्र. (अधिकृत प्रवेश)</span>
                  <strong className="tabular-nums">
                    {decrypting
                      ? 'डिक्रिप्ट होत आहे...'
                      : decryptedPii?.aadhaar
                      ? formatAadhaarDisplay(decryptedPii.aadhaar)
                      : selectedApp.aadhaarMasked}
                  </strong>
                </div>
                <div>
                  <span className="text-[#202820]/60 block text-xs">एकूण मागणी क्षेत्र</span>
                  <strong className="tabular-nums">{selectedApp.totalDemandArea || '—'}</strong>
                </div>
                <div>
                  <span className="text-[#202820]/60 block text-xs">गट क्रमांक</span>
                  <strong className="tabular-nums">{selectedApp.gatNumbersSummary || '—'}</strong>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#07552B]/15">
                <table className="w-full min-w-[680px] text-xs border-collapse text-center">
                  <thead>
                    <tr className="bg-[#EAF5E5] text-[#063D22] font-bold">
                      <th className="border border-[#07552B]/15 px-2 py-2">अ.क्र.</th>
                      <th className="border border-[#07552B]/15 px-2 py-2">पाण्याचा उद्भव</th>
                      <th className="border border-[#07552B]/15 px-2 py-2">दारे क्र.</th>
                      <th className="border border-[#07552B]/15 px-2 py-2">गट क्र.</th>
                      <th className="border border-[#07552B]/15 px-2 py-2">एकूण (हे/आर)</th>
                      <th className="border border-[#07552B]/15 px-2 py-2">प्रत्यक्ष (हे/आर)</th>
                      <th className="border border-[#07552B]/15 px-2 py-2">पिकाचे नाव</th>
                      <th className="border border-[#07552B]/15 px-2 py-2">मागणी (हे/आर)</th>
                      <th className="border border-[#07552B]/15 px-2 py-2">शेरा</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedApp.landRecords.map((r) => (
                      <tr key={r.serialNo}>
                        <td className="border border-[#07552B]/15 py-1.5 font-bold">
                          {toMarathiDigits(r.serialNo)}.
                        </td>
                        <td className="border border-[#07552B]/15 px-1.5">{r.waterSource || '—'}</td>
                        <td className="border border-[#07552B]/15 px-1.5">{r.gateNumber || '—'}</td>
                        <td className="border border-[#07552B]/15 px-1.5 font-semibold">{r.surveyGatNumber || '—'}</td>
                        <td className="border border-[#07552B]/15 px-1.5 tabular-nums">
                          {r.totalAreaHectare || '0'} / {r.totalAreaAre || '0'}
                        </td>
                        <td className="border border-[#07552B]/15 px-1.5 tabular-nums">
                          {r.possessionAreaHectare || '0'} / {r.possessionAreaAre || '0'}
                        </td>
                        <td className="border border-[#07552B]/15 px-1.5 font-semibold">{r.cropName || '—'}</td>
                        <td className="border border-[#07552B]/15 px-1.5 tabular-nums font-semibold">
                          {r.demandAreaHectare || '0'} / {r.demandAreaAre || '0'}
                        </td>
                        <td className="border border-[#07552B]/15 px-1.5">{r.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-[#FAF8EF] rounded-xl p-4 border border-[#07552B]/15 space-y-3">
                <h3 className="text-sm font-extrabold text-[#063D22]">
                  कार्यालयीन तपासणी व स्थिती अद्यतन
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="review-status" className="block text-xs font-bold text-[#202820] mb-1">
                      अर्जाची स्थिती
                    </label>
                    <select
                      id="review-status"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as ApplicationStatus)}
                      className="w-full h-10 rounded-lg border border-[#07552B]/25 px-3 text-sm font-semibold bg-white"
                    >
                      <option value="pending">प्रलंबित (Pending)</option>
                      <option value="approved">मंजूर (Approved)</option>
                      <option value="rejected">नाकारलेले (Rejected)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="review-remarks" className="block text-xs font-bold text-[#202820] mb-1">
                      कार्यालयीन शेरा
                    </label>
                    <input
                      id="review-remarks"
                      type="text"
                      maxLength={500}
                      placeholder="मंजुरी / त्रुटी / अनुपस्थितीचे कारण लिहा..."
                      value={editOfficeRemarks}
                      onChange={(e) => setEditOfficeRemarks(e.target.value)}
                      className="w-full h-10 rounded-lg border border-[#07552B]/25 px-3 text-sm bg-white"
                    />
                  </div>
                </div>

                {reviewMessage && (
                  <p className="text-xs font-bold text-[#07552B]">{reviewMessage}</p>
                )}

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-[#202820]/65">
                    टीप: कार्यालयीन स्वाक्षरी डिजिटलरीत्या तयार केली जात नाही; कागदी प्रतीवर प्रत्यक्ष स्वाक्षरी करावी.
                  </span>
                  <button
                    type="button"
                    disabled={savingReview}
                    onClick={() => void handleSaveReview()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60 shrink-0"
                  >
                    {savingReview ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>स्थिती जतन करा</span>
                  </button>
                </div>
              </div>

              {showPrintPreview && (
                <div className="pt-2">
                  <OfficialDocumentPreview
                    form={{
                      salutation: selectedApp.salutation,
                      applicantName: selectedApp.applicantName,
                      villageAddress: selectedApp.villageAddress,
                      mobile: selectedApp.mobile,
                      memberNumber: selectedApp.memberNumber,
                      distributionNumber: selectedApp.distributionNumber,
                      outletNumber: selectedApp.outletNumber,
                      dob: decryptedPii?.dob || '',
                      aadhaar: decryptedPii?.aadhaar || selectedApp.aadhaarMasked,
                      applicationDate: selectedApp.applicationDate,
                      season: selectedApp.season,
                      memberStatus: selectedApp.memberStatus,
                      landRecords: selectedApp.landRecords,
                      applicantRemarks: selectedApp.applicantRemarks,
                      consentAccepted: true,
                    }}
                    settings={{
                      ...settings,
                      fixedPrintedDate: selectedApp.fixedPrintedDate || settings.fixedPrintedDate,
                      seasonYear: selectedApp.seasonYear || settings.seasonYear,
                    }}
                    receipt={{
                      applicationNumber: selectedApp.applicationNumber,
                      applicantName: `${selectedApp.salutation} ${selectedApp.applicantName}`,
                      distributionNumber: selectedApp.distributionNumber,
                      applicationDate: selectedApp.applicationDate,
                      season: selectedApp.season,
                      seasonYear: selectedApp.seasonYear,
                      demandArea: selectedApp.totalDemandArea,
                      gatNumbers: selectedApp.gatNumbersSummary,
                      remarks: selectedApp.officeRemarks || '',
                    }}
                    applicationNumberDisplay={selectedApp.applicationNumber}
                    maskAadhaarInPreview={!decryptedPii?.aadhaar}
                  />
                </div>
              )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
