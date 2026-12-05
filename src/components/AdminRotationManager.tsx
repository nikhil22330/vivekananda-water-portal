import { useEffect, useState } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Clock, Loader2, RotateCcw, Save } from 'lucide-react';
import { EMPTY_ROTATION_SCHEDULE, RotationSchedule } from '../types/application';
import {
  evaluateRotationStatus,
  formatCurrentIstClock,
  formatIstDateDisplay,
  formatIstTimeDisplay,
  getCurrentIstDateAndTime,
  validateRotationSchedule,
} from '../utils/rotationLogic';
import { adminSaveRotationSchedule } from '../services/portalApi';

interface AdminRotationManagerProps {
  token: string;
  schedule: RotationSchedule;
  onScheduleUpdated: (next: RotationSchedule) => void;
}

export function AdminRotationManager({
  token,
  schedule,
  onScheduleUpdated,
}: AdminRotationManagerProps) {
  const [draft, setDraft] = useState<RotationSchedule>(schedule);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraft(schedule);
  }, [schedule]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const previewEval = evaluateRotationStatus(draft, nowMs);
  const liveEval = evaluateRotationStatus(schedule, nowMs);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const validationError = validateRotationSchedule(draft);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSaving(true);
    try {
      const saved = await adminSaveRotationSchedule(token, draft);
      onScheduleUpdated(saved);
      setSuccessMsg('रोटेशन वेळापत्रक यशस्वीरीत्या जतन झाले. मुख्यपृष्ठावर स्थिती त्वरित अद्यतनित झाली आहे.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'रोटेशन वेळापत्रक जतन करताना त्रुटी आली.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearSchedule = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      const cleared = await adminSaveRotationSchedule(token, { ...EMPTY_ROTATION_SCHEDULE });
      setDraft(cleared);
      onScheduleUpdated(cleared);
      setSuccessMsg('रोटेशन वेळापत्रक बंद केले गेले आहे (लाल स्थिती — रोटेशन बंद आहे).');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'वेळापत्रक बंद करताना त्रुटी आली.');
    } finally {
      setSaving(false);
    }
  };

  const handleFillNowIst = () => {
    const startIst = getCurrentIstDateAndTime(new Date());
    const endIst = getCurrentIstDateAndTime(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
    setDraft({
      startDate: startIst.date,
      startTime: startIst.time,
      endDate: endIst.date,
      endTime: endIst.time,
    });
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Schedule Configuration Form */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 bg-white rounded-2xl border border-[#07552B]/15 p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#063D22]">रोटेशन व्यवस्थापन</h2>
            <p className="text-xs sm:text-sm text-[#202820]/70 mt-0.5">
              भारतीय प्रमाणवेळ (Asia/Kolkata) नुसार पाणी आवर्तन सुरू व बंद करण्याची वेळ निश्चित करा.
            </p>
          </div>
          <button
            type="button"
            onClick={handleFillNowIst}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EAF5E5] hover:bg-[#d8ecd0] text-[#063D22] text-xs font-bold cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>सध्याची IST वेळ भरा</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="rot-start-date"
              className="block text-sm font-bold text-[#202820] mb-1.5"
            >
              रोटेशन सोडण्याचा दिनांक
            </label>
            <input
              id="rot-start-date"
              type="date"
              value={draft.startDate}
              onChange={(e) => setDraft((p) => ({ ...p, startDate: e.target.value }))}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div>
            <label
              htmlFor="rot-start-time"
              className="block text-sm font-bold text-[#202820] mb-1.5"
            >
              रोटेशन सोडण्याची वेळ (IST)
            </label>
            <input
              id="rot-start-time"
              type="time"
              value={draft.startTime}
              onChange={(e) => setDraft((p) => ({ ...p, startTime: e.target.value }))}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div>
            <label
              htmlFor="rot-end-date"
              className="block text-sm font-bold text-[#202820] mb-1.5"
            >
              रोटेशन बंद करण्याचा दिनांक
            </label>
            <input
              id="rot-end-date"
              type="date"
              value={draft.endDate}
              onChange={(e) => setDraft((p) => ({ ...p, endDate: e.target.value }))}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div>
            <label
              htmlFor="rot-end-time"
              className="block text-sm font-bold text-[#202820] mb-1.5"
            >
              रोटेशन बंद करण्याची वेळ (IST)
            </label>
            <input
              id="rot-end-time"
              type="time"
              value={draft.endTime}
              onChange={(e) => setDraft((p) => ({ ...p, endTime: e.target.value }))}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl bg-[#EAF5E5] border border-[#238B45]/35 px-4 py-3 text-sm font-semibold text-[#063D22]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#238B45]" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>रोटेशन वेळापत्रक जतन करा</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleClearSchedule()}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 hover:bg-red-100 text-[#991B1B] border border-red-200 text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            <RotateCcw className="w-4 h-4" />
            <span>रोटेशन बंद / रिकामे करा</span>
          </button>
        </div>
      </form>

      {/* Right: Live Preview + Currently Active Status */}
      <div className="lg:col-span-5 space-y-4">
        <div
          className={`rounded-2xl border p-6 shadow-xs ${
            previewEval.isActive
              ? 'bg-[#EAF5E5] border-[#238B45]/45'
              : 'bg-[#FEF2F2] border-[#E02020]/35'
          }`}
        >
          <p className="text-xs font-bold uppercase tracking-wide text-[#202820]/70">
            थेट स्थिती झलक (Preview)
          </p>
          <div className="mt-4 flex items-center gap-4">
            <span
              aria-hidden="true"
              className={`w-8 h-8 rounded-full border-2 border-white shrink-0 ${
                previewEval.isActive
                  ? 'bg-[#16A34A] shadow-[0_0_18px_5px_rgba(22,163,74,0.6)]'
                  : 'bg-[#DC2626] shadow-[0_0_18px_5px_rgba(220,38,38,0.55)]'
              }`}
            />
            <div>
              <p
                className={`text-xl font-extrabold ${
                  previewEval.isActive ? 'text-[#063D22]' : 'text-[#991B1B]'
                }`}
              >
                {previewEval.statusText}
              </p>
              <p className="text-xs text-[#202820]/75 tabular-nums mt-0.5">
                सध्याची IST वेळ: {formatCurrentIstClock(new Date(nowMs))}
              </p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-black/10 space-y-2 text-xs font-semibold text-[#202820]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[#202820]/70">
                <Calendar className="w-3.5 h-3.5" />
                सुरुवात:
              </span>
              <span className="tabular-nums">
                {formatIstDateDisplay(draft.startDate)}{' '}
                {draft.startTime ? `· ${formatIstTimeDisplay(draft.startTime)}` : ''}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[#202820]/70">
                <Clock className="w-3.5 h-3.5" />
                समाप्ती:
              </span>
              <span className="tabular-nums">
                {formatIstDateDisplay(draft.endDate)}{' '}
                {draft.endTime ? `· ${formatIstTimeDisplay(draft.endTime)}` : ''}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#07552B]/15 p-5 shadow-xs text-xs text-[#202820]/80 space-y-1.5">
          <p className="font-bold text-[#063D22] text-sm">सध्या जतन केलेली मुख्यपृष्ठ स्थिती:</p>
          <p>
            स्थिती:{' '}
            <strong className={liveEval.isActive ? 'text-[#07552B]' : 'text-[#991B1B]'}>
              {liveEval.statusText}
            </strong>
          </p>
          <p className="tabular-nums">
            सुरुवात: {formatIstDateDisplay(schedule.startDate)}{' '}
            {schedule.startTime ? `(${formatIstTimeDisplay(schedule.startTime)})` : ''}
          </p>
          <p className="tabular-nums">
            समाप्ती: {formatIstDateDisplay(schedule.endDate)}{' '}
            {schedule.endTime ? `(${formatIstTimeDisplay(schedule.endTime)})` : ''}
          </p>
        </div>
      </div>
    </div>
  );
}
