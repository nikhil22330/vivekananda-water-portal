import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Film,
  Loader2,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { InstitutionVideo } from '../types/application';
import {
  adminDeleteVideo,
  adminFetchVideos,
  adminUpdateVideo,
  adminUploadVideo,
} from '../services/portalApi';

interface AdminVideoManagerProps {
  token: string;
  onPublicVideosChanged: (visibleVideos: InstitutionVideo[]) => void;
}

export function AdminVideoManager({ token, onPublicVideosChanged }: AdminVideoManagerProps) {
  const [videos, setVideos] = useState<InstitutionVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Upload form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Edit modal/inline state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editOrder, setEditOrder] = useState(1);
  const [editEnabled, setEditEnabled] = useState(true);
  const [editThumbFile, setEditThumbFile] = useState<File | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const syncPublicList = (all: InstitutionVideo[]) => {
    const visible = [...all]
      .filter((v) => v.enabled)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    onPublicVideosChanged(visible);
  };

  const loadVideos = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await adminFetchVideos(token);
      setVideos(list);
      syncPublicList(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'व्हिडिओ यादी लोड करताना त्रुटी आली.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadVideos();
  }, [token]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!title.trim() || title.trim().length < 2) {
      setErrorMsg('कृपया व्हिडिओचे शीर्षक प्रविष्ट करा.');
      return;
    }
    if (!videoFile) {
      setErrorMsg('कृपया MP4 किंवा WebM व्हिडिओ फाइल निवडा.');
      return;
    }
    if (videoFile.size > 50 * 1024 * 1024) {
      setErrorMsg('व्हिडिओ फाइलचा आकार कमाल 50 MB असावा.');
      return;
    }
    if (thumbFile && thumbFile.size > 5 * 1024 * 1024) {
      setErrorMsg('थंबनेल प्रतिमेचा आकार कमाल 5 MB असावा.');
      return;
    }

    const fd = new FormData();
    fd.append('title', title.trim());
    fd.append('description', description.trim());
    fd.append('enabled', String(enabled));
    if (displayOrder.trim()) {
      fd.append('displayOrder', displayOrder.trim());
    }
    fd.append('video', videoFile);
    if (thumbFile) {
      fd.append('thumbnail', thumbFile);
    }

    setUploading(true);
    try {
      const created = await adminUploadVideo(token, fd);
      const next = [...videos, created].sort((a, b) => a.displayOrder - b.displayOrder);
      setVideos(next);
      syncPublicList(next);
      setTitle('');
      setDescription('');
      setDisplayOrder('');
      setEnabled(true);
      setVideoFile(null);
      setThumbFile(null);
      setStatusMsg('नवीन व्हिडिओ यशस्वीरीत्या अपलोड झाला आहे.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'व्हिडिओ अपलोड करताना त्रुटी आली.');
    } finally {
      setUploading(false);
    }
  };

  const handleToggleVisibility = async (video: InstitutionVideo) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const updated = await adminUpdateVideo(token, video.id, { enabled: !video.enabled });
      const next = videos.map((v) => (v.id === video.id ? updated : v));
      setVideos(next);
      syncPublicList(next);
      setStatusMsg(
        updated.enabled
          ? `"${updated.title}" मुख्यपृष्ठावर प्रकाशित केले आहे.`
          : `"${updated.title}" मुख्यपृष्ठावरून लपवले आहे.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'स्थिती बदलताना त्रुटी आली.');
    }
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= videos.length) return;

    const current = videos[index];
    const swapWith = videos[targetIdx];
    setErrorMsg(null);
    try {
      const newOrderA = swapWith.displayOrder === current.displayOrder ? targetIdx + 1 : swapWith.displayOrder;
      const newOrderB = swapWith.displayOrder === current.displayOrder ? index + 1 : current.displayOrder;

      const [u1, u2] = await Promise.all([
        adminUpdateVideo(token, current.id, { displayOrder: newOrderA }),
        adminUpdateVideo(token, swapWith.id, { displayOrder: newOrderB }),
      ]);
      const next = videos
        .map((v) => (v.id === u1.id ? u1 : v.id === u2.id ? u2 : v))
        .sort((a, b) => a.displayOrder - b.displayOrder);
      setVideos(next);
      syncPublicList(next);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'क्रम बदलताना त्रुटी आली.');
    }
  };

  const startEdit = (v: InstitutionVideo) => {
    setEditingId(v.id);
    setEditTitle(v.title);
    setEditDescription(v.description);
    setEditOrder(v.displayOrder);
    setEditEnabled(v.enabled);
    setEditThumbFile(null);
    setErrorMsg(null);
    setStatusMsg(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    if (!editTitle.trim() || editTitle.trim().length < 2) {
      setErrorMsg('कृपया वैध शीर्षक प्रविष्ट करा.');
      return;
    }

    setSavingEdit(true);
    setErrorMsg(null);
    try {
      let updated: InstitutionVideo;
      if (editThumbFile) {
        const fd = new FormData();
        fd.append('title', editTitle.trim());
        fd.append('description', editDescription.trim());
        fd.append('displayOrder', String(editOrder));
        fd.append('enabled', String(editEnabled));
        fd.append('thumbnail', editThumbFile);
        updated = await adminUpdateVideo(token, editingId, fd);
      } else {
        updated = await adminUpdateVideo(token, editingId, {
          title: editTitle.trim(),
          description: editDescription.trim(),
          displayOrder: editOrder,
          enabled: editEnabled,
        });
      }
      const next = videos
        .map((v) => (v.id === editingId ? updated : v))
        .sort((a, b) => a.displayOrder - b.displayOrder);
      setVideos(next);
      syncPublicList(next);
      setEditingId(null);
      setStatusMsg('व्हिडिओ तपशील यशस्वीरीत्या अद्यतनित झाले.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'व्हिडिओ अद्यतनित करताना त्रुटी आली.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (video: InstitutionVideo) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await adminDeleteVideo(token, video.id);
      const next = videos.filter((v) => v.id !== video.id);
      setVideos(next);
      syncPublicList(next);
      if (editingId === video.id) setEditingId(null);
      setStatusMsg(`"${video.title}" व्हिडिओ हटवला गेला.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'व्हिडिओ हटवताना त्रुटी आली.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload New Video Form */}
      <form
        onSubmit={handleUpload}
        className="bg-white rounded-2xl border border-[#07552B]/15 p-6 shadow-xs space-y-4"
      >
        <div>
          <h2 className="text-lg font-extrabold text-[#063D22]">
            व्हिडिओ व्यवस्थापन — नवीन व्हिडिओ अपलोड करा
          </h2>
          <p className="text-xs sm:text-sm text-[#202820]/70 mt-0.5">
            संस्थेच्या कामाचे प्रत्यक्ष MP4/WebM व्हिडिओ (कमाल 50MB) आणि थंबनेल प्रतिमा (JPG/PNG/WebP, कमाल 5MB) अपलोड करा.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="vid-title" className="block text-sm font-bold text-[#202820] mb-1">
              व्हिडिओ शीर्षक <span className="text-[#E02020]">*</span>
            </label>
            <input
              id="vid-title"
              type="text"
              required
              maxLength={140}
              placeholder="उदा. कालवा स्वच्छता व पाणी आवर्तन कार्य"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="vid-desc" className="block text-sm font-bold text-[#202820] mb-1">
              व्हिडिओ वर्णन
            </label>
            <textarea
              id="vid-desc"
              rows={2}
              maxLength={600}
              placeholder="व्हिडिओबद्दल थोडक्यात माहिती लिहा..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[#07552B]/25 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div>
            <label htmlFor="vid-file" className="block text-sm font-bold text-[#202820] mb-1">
              व्हिडिओ फाइल (MP4 / WebM) <span className="text-[#E02020]">*</span>
            </label>
            <input
              id="vid-file"
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs sm:text-sm file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-[#EAF5E5] file:text-[#063D22] file:font-bold file:cursor-pointer border border-[#07552B]/20 rounded-xl p-1.5"
            />
          </div>

          <div>
            <label htmlFor="vid-thumb" className="block text-sm font-bold text-[#202820] mb-1">
              थंबनेल प्रतिमा (ऐच्छिक — JPG / PNG / WebP)
            </label>
            <input
              id="vid-thumb"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setThumbFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs sm:text-sm file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-[#EAF5E5] file:text-[#063D22] file:font-bold file:cursor-pointer border border-[#07552B]/20 rounded-xl p-1.5"
            />
          </div>

          <div>
            <label htmlFor="vid-order" className="block text-sm font-bold text-[#202820] mb-1">
              प्रदर्शन क्रम (Display Order)
            </label>
            <input
              id="vid-order"
              type="number"
              min={1}
              max={1000}
              placeholder={String(videos.length + 1)}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm tabular-nums bg-white focus:outline-none focus:ring-2 focus:ring-[#07552B]"
            />
          </div>

          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#063D22] cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="w-5 h-5 rounded accent-[#07552B] cursor-pointer"
              />
              <span>मुख्यपृष्ठावर त्वरित प्रकाशित करा</span>
            </label>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {statusMsg && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl bg-[#EAF5E5] border border-[#238B45]/35 px-4 py-3 text-sm font-semibold text-[#063D22]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#238B45]" />
            <span>{statusMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={uploading}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          <span>व्हिडिओ अपलोड करा</span>
        </button>
      </form>

      {/* Existing Videos Management List */}
      <div className="bg-white rounded-2xl border border-[#07552B]/15 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base sm:text-lg font-extrabold text-[#063D22] flex items-center gap-2">
            <Film className="w-5 h-5 text-[#238B45]" />
            <span>अपलोड केलेले व्हिडिओ ({videos.length})</span>
          </h3>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-[#202820]/70">
            <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
            व्हिडिओ लोड होत आहेत...
          </div>
        ) : videos.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#202820]/70">
            कोणताही व्हिडिओ अपलोड केलेला नाही.
          </p>
        ) : (
          <div className="space-y-3">
            {videos.map((v, idx) => (
              <div
                key={v.id}
                className={`rounded-xl border p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between ${
                  v.enabled
                    ? 'bg-[#FAF8EF]/65 border-[#07552B]/15'
                    : 'bg-neutral-50 border-neutral-200 opacity-80'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className="w-28 aspect-video rounded-lg overflow-hidden bg-[#063D22] shrink-0 border border-[#07552B]/15">
                    {v.thumbnailUrl ? (
                      <img
                        src={v.thumbnailUrl}
                        alt={v.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <video
                        src={v.videoUrl}
                        muted
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#07552B] tabular-nums">
                      <span>क्रम #{v.displayOrder}</span>
                      <span aria-hidden="true">·</span>
                      <span className={v.enabled ? 'text-[#07552B]' : 'text-[#991B1B]'}>
                        {v.enabled ? 'प्रकाशित (Visible)' : 'लपवलेले (Hidden)'}
                      </span>
                    </div>
                    <h4 className="mt-0.5 text-sm sm:text-base font-extrabold text-[#063D22] truncate">
                      {v.title}
                    </h4>
                    <p className="text-xs text-[#202820]/75 line-clamp-2 mt-0.5">
                      {v.description || '—'}
                    </p>
                  </div>
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleReorder(idx, -1)}
                    aria-label={`${v.title} वर न्या`}
                    className="w-8 h-8 rounded-lg inline-flex items-center justify-center bg-white border border-[#07552B]/20 text-[#063D22] hover:bg-[#EAF5E5] cursor-pointer disabled:opacity-35"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === videos.length - 1}
                    onClick={() => void handleReorder(idx, 1)}
                    aria-label={`${v.title} खाली न्या`}
                    className="w-8 h-8 rounded-lg inline-flex items-center justify-center bg-white border border-[#07552B]/20 text-[#063D22] hover:bg-[#EAF5E5] cursor-pointer disabled:opacity-35"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleVisibility(v)}
                    aria-label={v.enabled ? `${v.title} लपवा` : `${v.title} प्रकाशित करा`}
                    className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-xs font-bold cursor-pointer ${
                      v.enabled
                        ? 'bg-[#EAF5E5] text-[#063D22] hover:bg-[#d8ecd0]'
                        : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    {v.enabled ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{v.enabled ? 'लपवा' : 'दाखवा'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(v)}
                    aria-label={`${v.title} संपादित करा`}
                    className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-[#07552B] text-white text-xs font-bold hover:bg-[#063D22] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>संपादित</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(v)}
                    aria-label={`${v.title} हटवा`}
                    className="w-8 h-8 rounded-lg inline-flex items-center justify-center bg-red-50 hover:bg-red-100 text-[#E02020] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Video Modal */}
      {editingId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-video-title"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl border border-[#07552B]/20 max-w-lg w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 id="edit-video-title" className="text-lg font-extrabold text-[#063D22]">
                व्हिडिओ तपशील संपादित करा
              </h3>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                aria-label="बंद करा"
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#FAF8EF] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label htmlFor="edit-vid-title" className="block text-sm font-bold text-[#202820] mb-1">
                शीर्षक
              </label>
              <input
                id="edit-vid-title"
                type="text"
                required
                maxLength={140}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="edit-vid-desc" className="block text-sm font-bold text-[#202820] mb-1">
                वर्णन
              </label>
              <textarea
                id="edit-vid-desc"
                rows={3}
                maxLength={600}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full rounded-xl border border-[#07552B]/25 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="edit-vid-order" className="block text-sm font-bold text-[#202820] mb-1">
                  प्रदर्शन क्रम
                </label>
                <input
                  id="edit-vid-order"
                  type="number"
                  min={1}
                  max={1000}
                  value={editOrder}
                  onChange={(e) => setEditOrder(Number(e.target.value) || 1)}
                  className="w-full h-11 rounded-xl border border-[#07552B]/25 px-3 text-sm tabular-nums"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-sm font-bold text-[#063D22] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editEnabled}
                    onChange={(e) => setEditEnabled(e.target.checked)}
                    className="w-5 h-5 rounded accent-[#07552B]"
                  />
                  <span>प्रकाशित ठेवा</span>
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="edit-vid-thumb" className="block text-sm font-bold text-[#202820] mb-1">
                नवीन थंबनेल बदला (ऐच्छिक)
              </label>
              <input
                id="edit-vid-thumb"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setEditThumbFile(e.target.files?.[0] ?? null)}
                className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#EAF5E5] file:text-[#063D22] file:font-bold border border-[#07552B]/20 rounded-xl p-1.5"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="px-4 py-2.5 rounded-xl bg-[#FAF8EF] text-[#063D22] text-sm font-bold cursor-pointer"
              >
                रद्द करा
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {savingEdit ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>बदल जतन करा</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
