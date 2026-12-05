import { ArrowRight, ChevronRight, FileText, Home } from 'lucide-react';
import {
  FounderInstitutionProfile,
  InstitutionSettings,
  PublicBankDetails,
} from '../types/application';
import { AboutContactSection } from './AboutContactSection';
import { BankDetailsSection } from './BankDetailsSection';
import { BeneficiaryAreaSection } from './BeneficiaryAreaSection';
import { FounderHistorySection } from './FounderHistorySection';
import { PopupReveal } from './MotionPrimitives';

interface AboutPageProps {
  settings: InstitutionSettings;
  bankDetails: PublicBankDetails;
  founderProfile: FounderInstitutionProfile;
  onNavigatePath: (path: string, hash?: string) => void;
}

export function AboutPage({
  settings,
  bankDetails,
  founderProfile,
  onNavigatePath,
}: AboutPageProps) {
  return (
    <div className="bg-[#FAF8EF]">
      {/* Breadcrumb & Editorial Institutional Page Header */}
      <section className="bg-gradient-to-b from-[#063D22] to-[#07552B] text-white py-10 sm:py-14 border-b border-[#238B45]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="ब्रेडक्रंब नेव्हिगेशन" className="mb-5">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#EAF5E5]/90 font-semibold">
              <li>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/');
                  }}
                  className="inline-flex items-center gap-1.5 hover:text-white underline-offset-4 hover:underline"
                >
                  <Home className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>मुख्यपृष्ठ</span>
                </a>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="w-4 h-4 text-[#EAF5E5]/60" />
              </li>
              <li aria-current="page" className="text-white font-bold">
                संस्थेबद्दल, संस्थापक व बँक तपशील
              </li>
            </ol>
          </nav>

          <PopupReveal immediate className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#EAF5E5]/85">
                स्थापना : {founderProfile.establishmentDate} · {founderProfile.location}
              </p>
              <h1 className="mt-2 text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                {founderProfile.institutionName}
              </h1>
            </div>

            <button
              type="button"
              onClick={() => onNavigatePath('/', '#application-form')}
              className="self-start lg:self-auto inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-[#EAF5E5] text-[#063D22] text-sm font-extrabold shadow-sm transition-colors cursor-pointer shrink-0"
            >
              <FileText className="w-4 h-4 text-[#07552B]" aria-hidden="true" />
              <span>ऑनलाइन पाणी मागणी अर्ज भरा</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </PopupReveal>
        </div>
      </section>

      <FounderHistorySection profile={founderProfile} compactHeader />
      <BankDetailsSection bankDetails={bankDetails} />
      <BeneficiaryAreaSection />
      <AboutContactSection
        settings={settings}
        bankDetails={bankDetails}
        onNavigatePath={onNavigatePath}
        omitBankAndFaq
      />
    </div>
  );
}
