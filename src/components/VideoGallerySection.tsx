import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Film, Play, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { InstitutionVideo } from '../types/application';
import {
  EASE_PREMIUM,
  MODAL_BACKDROP_MOTION,
  MODAL_PANEL_MOTION,
  PopupReveal,
} from './MotionPrimitives';

interface VideoGallerySectionProps {
  videos: InstitutionVideo[];
}

export function VideoGallerySection({ videos }: VideoGallerySectionProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const visibleVideos = videos.filter((v) => v.enabled);
  const activeVideo = activeIndex !== null ? visibleVideos[activeIndex] ?? null : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveIndex(null);
      } else if (e.key === 'ArrowRight' && visibleVideos.length > 1) {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % visibleVideos.length));
      } else if (e.key === 'ArrowLeft' && visibleVideos.length > 1) {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + visibleVideos.length) % visibleVideos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, visibleVideos.length]);

  return (
    <section
      id="institution-videos"
      aria-labelledby="videos-section-heading"
      className="py-12 sm:py-16 bg-white border-b border-[#07552B]/10 scroll-mt-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <PopupReveal className="text-center mb-9">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#07552B]">
            <Film className="w-4 h-4 text-[#238B45]" aria-hidden="true" />
            <span>कालवा स्वच्छता, पाणी आवर्तन व प्रत्यक्ष क्षेत्रीय कार्य</span>
          </div>
          <h2
            id="videos-section-heading"
            className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#063D22] tracking-tight"
          >
            संस्थेच्या कामाचे व्हिडिओ
          </h2>
          <div className="mt-2.5 w-20 h-1 rounded-full bg-[#238B45] mx-auto" aria-hidden="true" />
        </PopupReveal>

        {/* Empty State or Large Responsive Video Gallery */}
        {visibleVideos.length === 0 ? (
          <PopupReveal>
            <div
              data-testid="videos-empty-state"
              className="max-w-2xl mx-auto rounded-2xl bg-[#FAF8EF] border border-[#07552B]/15 px-6 py-12 text-center"
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EAF5E5] text-[#07552B] flex items-center justify-center">
                <Film className="w-7 h-7" aria-hidden="true" />
              </div>
              <p className="mt-4 text-base sm:text-lg font-bold text-[#063D22]">
                संस्थेच्या कामाचे व्हिडिओ लवकरच येथे पाहता येतील.
              </p>
            </div>
          </PopupReveal>
        ) : (
          <div
            data-testid="videos-gallery-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {visibleVideos.map((video, idx) => (
              <motion.article
                key={video.id}
                initial={{ opacity: 0, y: 16, scale: 0.975, filter: 'blur(6px)' }}
                whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: 0.5,
                  delay: Math.min(idx * 0.08, 0.24),
                  ease: EASE_PREMIUM,
                }}
                className="group bg-[#FAF8EF] rounded-2xl border border-[#07552B]/15 overflow-hidden shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col"
              >
                {/* Large 16:9 Thumbnail + Play Trigger */}
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`व्हिडिओ पहा: ${video.title}`}
                  className="relative w-full aspect-video bg-[#063D22] overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07552B]"
                >
                  {video.thumbnailUrl ? (
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <video
                      src={video.videoUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#063D22]/75 via-[#063D22]/20 to-transparent group-hover:via-[#063D22]/10 transition-colors"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="w-16 h-16 rounded-full bg-white/95 text-[#07552B] shadow-lg flex items-center justify-center group-hover:scale-108 group-hover:bg-[#238B45] group-hover:text-white transition-all duration-200">
                      <Play className="w-7 h-7 fill-current ml-1" aria-hidden="true" />
                    </span>
                  </div>
                </button>

                {/* Title & Description */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#063D22] leading-snug group-hover:text-[#07552B] transition-colors">
                      {video.title}
                    </h3>
                    {video.description && (
                      <p className="mt-2 text-sm text-[#202820]/80 leading-relaxed line-clamp-3">
                        {video.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#07552B]/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[#07552B] hover:text-[#238B45] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>व्हिडिओ पहा</span>
                    </button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>

      {/* Responsive Lightbox Video Player Modal with smooth blur-to-clear scale-up animation */}
      <AnimatePresence>
        {activeVideo && activeIndex !== null && (
          <motion.div
            key="video-lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="video-player-title"
            {...MODAL_BACKDROP_MOTION}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setActiveIndex(null);
            }}
          >
            <motion.div
              key="video-lightbox-panel"
              {...MODAL_PANEL_MOTION}
              className="bg-white rounded-2xl border border-[#07552B]/25 max-w-4xl w-full overflow-hidden shadow-2xl"
            >
              <div className="bg-[#063D22] text-white px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 id="video-player-title" className="text-base sm:text-lg font-extrabold truncate">
                    {activeVideo.title}
                  </h3>
                  <p className="text-xs text-white/75 tabular-nums">
                    व्हिडिओ {activeIndex + 1} / {visibleVideos.length}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label="व्हिडिओ प्लेअर बंद करा"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-white/85 hover:bg-white/15 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-black flex items-center justify-center">
                <video
                  key={activeVideo.id}
                  src={activeVideo.videoUrl}
                  poster={activeVideo.thumbnailUrl || undefined}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[65vh] object-contain"
                />
              </div>

              <div className="p-5 bg-[#FAF8EF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-[#202820] leading-relaxed">
                  {activeVideo.description || activeVideo.title}
                </p>

                {visibleVideos.length > 1 && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex(
                          (activeIndex - 1 + visibleVideos.length) % visibleVideos.length
                        )
                      }
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white border border-[#07552B]/20 text-sm font-bold text-[#063D22] hover:bg-[#EAF5E5] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>मागील</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIndex((activeIndex + 1) % visibleVideos.length)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#07552B] text-white text-sm font-bold hover:bg-[#063D22] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <span>पुढील</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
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
