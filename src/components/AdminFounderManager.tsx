import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react';
import { FounderInstitutionProfile } from '../types/application';
import { adminSaveFounderProfile, adminUploadFounderPhotos } from '../services/portalApi';

interface AdminFounderManagerProps {
  token: string;
  profile: FounderInstitutionProfile;
  onProfileUpdated: (next: FounderInstitutionProfile) => void;
}

export function AdminFounderManager({
  token,
  profile,
  onProfileUpdated,
}: AdminFounderManagerProps) {
  const [founderName, setFounderName] = useState(profile.founderName);
  const [institutionName, setInstitutionName] = useState(profile.institutionName);
  const [establishmentDate, setEstablishmentDate] = useState(profile.establishmentDate);
  const [location, setLocation] = useState(profile.location);
  const [introduction, setIntroduction] = useState(profile.introduction);
  const [history, setHistory] = useState(profile.history);
  const [objectives, setObjectives] = useState<string[]>(profile.objectives);
  const [chairmanName, setChairmanName] = useState(profile.chairmanName);
  const [committeeInfo, setCommitteeInfo] = useState(profile.committeeInfo);

  const [founderFile, setFounderFile] = useState<File | null>(null);
  const [chairmanFile, setChairmanFile] = useState<File | null>(null);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setFounderName(profile.founderName);
    setInstitutionName(profile.institutionName);
    setEstablishmentDate(profile.establishmentDate);
    setLocation(profile.location);
    setIntroduction(profile.introduction);
    setHistory(profile.history);
    setObjectives(profile.objectives);
    setChairmanName(profile.chairmanName);
    setCommitteeInfo(profile.committeeInfo);
  }, [profile]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const updated = await adminSaveFounderProfile(token, {
        founderName,
        institutionName,
        establishmentDate,
        location,
        introduction,
        history,
        objectives: objectives.map((o) => o.trim()).filter(Boolean),
        chairmanName,
        committeeInfo,
      });
      onProfileUpdated(updated);
      setStatusMsg('संस्थापक, इतिहास व कार्यकारी समितीची माहिती यशस्वीरित्या जतन झाली आहे.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'माहिती जतन करताना त्रुटी आली.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadPhotos = async (e: FormEvent) => {
    e.preventDefault();
    if (!founderFile && !chairmanFile) {
      setErrorMsg('कृपया अपलोड करण्यासाठी किमान एक फोटो निवडा.');
      return;
    }
    setUploading(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const fd = new FormData();
      if (founderFile) fd.append('founderPhoto', founderFile);
      if (chairmanFile) fd.append('chairmanPhoto', chairmanFile);
      const updated = await adminUploadFounderPhotos(token, fd);
      onProfileUpdated(updated);
      setFounderFile(null);
      setChairmanFile(null);
      setStatusMsg('फोटो यशस्वीरित्या अद्यतनित केला गेला आहे.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'फोटो अपलोड करताना त्रुटी आली.');
    } finally {
      setUploading(false);
    }
  };

  const handleObjectiveChange = (index: number, value: string) => {
    setObjectives((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  };

  const addObjective = () => {
    if (objectives.length >= 12) return;
    setObjectives((prev) => [...prev, '']);
  };

  const removeObjective = (index: number) => {
    setObjectives((prev) => prev.filter((_, idx) => idx !== index));
  };

  const onFilePick = (setter: (f: File | null) => void) => (e: ChangeEvent<HTMLInputElement>) => {
    setter(e.target.files?.[0] || null);
  };

  return (
    <div className="space-y-6">
      {/* Founder, History & Committee Text Editor */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-[#07552B]/15 p-5 sm:p-7 shadow-xs space-y-5"
      >
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF5E5] text-[#07552B] flex items-center justify-center shrink-0">
            <UserRound className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#063D22]">
              संस्थापक, इतिहास व कार्यकारी समिती व्यवस्थापन
            </h2>
            <p className="text-xs sm:text-sm text-[#202820]/70 mt-0.5">
              संस्थापकाचे नाव, स्थापना दिनांक, संस्थेचा इतिहास, उद्दिष्टे आणि अध्यक्षांची माहिती येथे अद्यतनित करा.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="admin-founder-name" className="block text-sm font-bold text-[#063D22] mb-1">
              संस्थापकाचे नाव *
            </label>
            <input
              id="admin-founder-name"
              type="text"
              required
              value={founderName}
              onChange={(e) => setFounderName(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div>
            <label htmlFor="admin-est-date" className="block text-sm font-bold text-[#063D22] mb-1">
              स्थापना दिनांक *
            </label>
            <input
              id="admin-est-date"
              type="text"
              required
              value={establishmentDate}
              onChange={(e) => setEstablishmentDate(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div>
            <label htmlFor="admin-inst-name" className="block text-sm font-bold text-[#063D22] mb-1">
              संस्थेचे नाव *
            </label>
            <input
              id="admin-inst-name"
              type="text"
              required
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div>
            <label htmlFor="admin-inst-loc" className="block text-sm font-bold text-[#063D22] mb-1">
              स्थान / पत्ता
            </label>
            <input
              id="admin-inst-loc"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="admin-inst-intro" className="block text-sm font-bold text-[#063D22] mb-1">
              संस्थेचा परिचय
            </label>
            <textarea
              id="admin-inst-intro"
              rows={3}
              value={introduction}
              onChange={(e) => setIntroduction(e.target.value)}
              className="w-full rounded-xl border border-[#07552B]/25 p-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="admin-inst-history" className="block text-sm font-bold text-[#063D22] mb-1">
              संस्थेचा इतिहास व कार्यप्रवास
            </label>
            <textarea
              id="admin-inst-history"
              rows={3}
              value={history}
              onChange={(e) => setHistory(e.target.value)}
              className="w-full rounded-xl border border-[#07552B]/25 p-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>
        </div>

        {/* Editable Objectives List */}
        <div className="rounded-2xl bg-[#FAF8EF] border border-[#07552B]/15 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-extrabold text-[#063D22]">संस्थेची मुख्य उद्दिष्टे</span>
            <button
              type="button"
              onClick={addObjective}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF5E5] hover:bg-[#d8ecd0] text-[#063D22] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>उद्दिष्ट जोडा</span>
            </button>
          </div>
          <div className="space-y-2">
            {objectives.map((obj, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label={`उद्दिष्ट ${idx + 1}`}
                  value={obj}
                  onChange={(e) => handleObjectiveChange(idx, e.target.value)}
                  className="flex-1 h-10 rounded-xl border border-[#07552B]/20 px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
                />
                <button
                  type="button"
                  onClick={() => removeObjective(idx)}
                  aria-label="उद्दिष्ट काढा"
                  className="w-10 h-10 rounded-xl bg-white hover:bg-red-50 text-red-600 border border-red-200 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Optional Chairman & Committee Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#07552B]/10">
          <div>
            <label htmlFor="admin-chairman-name" className="block text-sm font-bold text-[#063D22] mb-1">
              अध्यक्षाचे नाव (ऐच्छिक)
            </label>
            <input
              id="admin-chairman-name"
              type="text"
              placeholder="अध्यक्षाचे नाव प्रविष्ट केल्यास वेबसाइटवर दिसेल"
              value={chairmanName}
              onChange={(e) => setChairmanName(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="admin-committee-info" className="block text-sm font-bold text-[#063D22] mb-1">
              कार्यकारी समिती / अतिरिक्त माहिती (ऐच्छिक)
            </label>
            <textarea
              id="admin-committee-info"
              rows={2}
              placeholder="समिती सदस्य किंवा कार्यालयीन माहिती"
              value={committeeInfo}
              onChange={(e) => setCommitteeInfo(e.target.value)}
              className="w-full rounded-xl border border-[#07552B]/25 p-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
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
          <span>संस्थापक व इतिहास माहिती जतन करा</span>
        </button>
      </form>

      {/* Photo Uploads */}
      <form
        onSubmit={handleUploadPhotos}
        className="bg-white rounded-2xl border border-[#07552B]/15 p-5 sm:p-7 shadow-xs space-y-5"
      >
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF5E5] text-[#07552B] flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-[#063D22]">
              संस्थापक व अध्यक्ष फोटो अद्यतनित करा
            </h3>
            <p className="text-xs sm:text-sm text-[#202820]/70 mt-0.5">
              JPG, PNG किंवा WebP फोटो निवडा (कमाल 5MB).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[#07552B]/15 p-4 bg-[#FAF8EF]/60 space-y-3">
            <label htmlFor="admin-upload-founder" className="block text-sm font-bold text-[#063D22]">
              संस्थापकाचा फोटो बदला
            </label>
            <input
              id="admin-upload-founder"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onFilePick(setFounderFile)}
              className="block w-full text-xs text-[#202820] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#EAF5E5] file:text-[#063D22] hover:file:bg-[#d8ecd0]"
            />
            {profile.founderPhotoUrl && (
              <img
                src={profile.founderPhotoUrl}
                alt="सध्याचा संस्थापक फोटो"
                className="w-24 h-28 object-cover object-top rounded-xl border border-[#07552B]/20"
              />
            )}
          </div>

          <div className="rounded-xl border border-[#07552B]/15 p-4 bg-[#FAF8EF]/60 space-y-3">
            <label htmlFor="admin-upload-chairman" className="block text-sm font-bold text-[#063D22]">
              अध्यक्षाचा फोटो अपलोड करा (ऐच्छिक)
            </label>
            <input
              id="admin-upload-chairman"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onFilePick(setChairmanFile)}
              className="block w-full text-xs text-[#202820] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#EAF5E5] file:text-[#063D22] hover:file:bg-[#d8ecd0]"
            />
            {profile.chairmanPhotoUrl && (
              <img
                src={profile.chairmanPhotoUrl}
                alt="सध्याचा अध्यक्ष फोटो"
                className="w-24 h-28 object-cover object-top rounded-xl border border-[#07552B]/20"
              />
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={uploading || (!founderFile && !chairmanFile)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          <span>निवडलेले फोटो अपलोड करा</span>
        </button>
      </form>
    </div>
  );
}
