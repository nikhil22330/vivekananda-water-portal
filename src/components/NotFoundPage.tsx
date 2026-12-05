import { ArrowLeft, Compass, FileText, Info } from 'lucide-react';
import { PopupReveal } from './MotionPrimitives';

interface NotFoundPageProps {
  onNavigatePath: (path: string, hash?: string) => void;
}

export function NotFoundPage({ onNavigatePath }: NotFoundPageProps) {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="min-h-[72vh] flex items-center justify-center px-4 py-16 bg-[#FAF8EF]"
    >
      <PopupReveal immediate className="max-w-xl w-full bg-white rounded-3xl border border-[#07552B]/15 shadow-sm p-8 sm:p-10 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#EAF5E5] text-[#07552B] flex items-center justify-center">
          <Compass className="w-8 h-8" aria-hidden="true" />
        </div>
        <p className="text-xs font-extrabold uppercase tracking-widest text-[#238B45] tabular-nums">
          त्रुटी क्र. 404
        </p>
        <h1
          id="not-found-heading"
          className="text-2xl sm:text-3xl font-extrabold text-[#063D22]"
        >
          आपण शोधत असलेले पृष्ठ सापडले नाही
        </h1>
        <p className="text-sm sm:text-base text-[#202820]/75 leading-relaxed">
          ही लिंक चुकीची असू शकते किंवा पृष्ठ हलवले गेले असावे. कृपया स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी यांच्या मुख्यपृष्ठावर परत जा.
        </p>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigatePath('/')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#07552B] hover:bg-[#063D22] text-white text-sm font-bold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>मुख्यपृष्ठावर जा</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigatePath('/', '#application-form')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#EAF5E5] hover:bg-[#d8ecd0] text-[#063D22] text-sm font-bold transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>पाणी मागणी अर्ज</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigatePath('/about')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FAF8EF] hover:bg-[#EAF5E5] text-[#063D22] border border-[#07552B]/20 text-sm font-bold transition-colors cursor-pointer"
          >
            <Info className="w-4 h-4" aria-hidden="true" />
            <span>संस्थेबद्दल</span>
          </button>
        </div>
      </PopupReveal>
    </section>
  );
}
