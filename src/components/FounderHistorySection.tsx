import { Building2, Calendar, MapPin, Users } from 'lucide-react';
import { FounderInstitutionProfile } from '../types/application';
import { PopupReveal } from './MotionPrimitives';

interface FounderHistorySectionProps {
  profile: FounderInstitutionProfile;
  compactHeader?: boolean;
}

export function FounderHistorySection({
  profile,
  compactHeader = false,
}: FounderHistorySectionProps) {
  const hasChairmanBlock = Boolean(
    profile.chairmanName.trim() || profile.chairmanPhotoUrl.trim() || profile.committeeInfo.trim()
  );

  return (
    <section
      id="founder-history"
      aria-labelledby="founder-history-heading"
      className="py-10 sm:py-14 bg-white border-b border-[#07552B]/10 scroll-mt-16"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <PopupReveal immediate={compactHeader} className="mb-7">
          <h2
            id="founder-history-heading"
            className="text-2xl sm:text-3xl font-extrabold text-[#063D22] tracking-tight"
          >
            संस्थापक
          </h2>
          <div className="mt-2 w-16 h-1 rounded-full bg-[#238B45]" aria-hidden="true" />
        </PopupReveal>

        <PopupReveal immediate={compactHeader}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center bg-[#FAF8EF]/80 rounded-2xl border border-[#07552B]/15 p-5 sm:p-7 shadow-xs">
            {/* Founder Photograph */}
            <div className="md:col-span-5">
              <div className="group aspect-[4/5] w-full max-w-[320px] mx-auto rounded-2xl overflow-hidden border border-[#07552B]/15 bg-[#EAF5E5] shadow-xs">
                <img
                  src={profile.founderPhotoUrl}
                  alt={`${profile.founderName} — संस्थापक, ${profile.institutionName}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </div>
            </div>

            {/* Configured Founder Details */}
            <div className="md:col-span-7 space-y-4">
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#063D22] tracking-tight">
                {profile.founderName}
              </h3>

              <div className="space-y-3 pt-2 border-t border-[#07552B]/10 text-sm sm:text-base">
                <div className="flex items-start gap-3 text-[#063D22]">
                  <Building2 className="w-5 h-5 mt-0.5 text-[#238B45] shrink-0" aria-hidden="true" />
                  <span className="font-bold leading-snug">{profile.institutionName}</span>
                </div>

                <div className="flex items-center gap-3 text-[#202820]/90">
                  <Calendar className="w-5 h-5 text-[#238B45] shrink-0" aria-hidden="true" />
                  <span>
                    <strong className="text-[#063D22]">स्थापना दिनांक :</strong> {profile.establishmentDate}
                  </span>
                </div>

                <div className="flex items-start gap-3 text-[#202820]/85">
                  <MapPin className="w-5 h-5 mt-0.5 text-[#238B45] shrink-0" aria-hidden="true" />
                  <span className="leading-snug">{profile.location}</span>
                </div>
              </div>

              {/* Optional Chairman & Committee Block (Displayed only if configured by Admin) */}
              {hasChairmanBlock && (
                <div className="pt-4 mt-4 border-t border-[#07552B]/10 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  {profile.chairmanPhotoUrl && (
                    <img
                      src={profile.chairmanPhotoUrl}
                      alt={`${profile.chairmanName || 'अध्यक्ष'} — ${profile.institutionName}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-18 h-18 rounded-xl object-cover object-top border border-[#07552B]/20 shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#238B45]">
                      <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>अध्यक्ष व कार्यकारी समिती</span>
                    </div>
                    {profile.chairmanName && (
                      <p className="mt-1 text-base font-extrabold text-[#063D22]">
                        अध्यक्ष : {profile.chairmanName}
                      </p>
                    )}
                    {profile.committeeInfo && (
                      <p className="mt-1 text-sm text-[#202820]/85 leading-relaxed whitespace-pre-line">
                        {profile.committeeInfo}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </PopupReveal>
      </div>
    </section>
  );
}

