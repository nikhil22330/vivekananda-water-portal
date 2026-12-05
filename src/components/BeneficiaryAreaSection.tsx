import { LandPlot, Sprout } from 'lucide-react';
import { PopupReveal } from './MotionPrimitives';

const BENEFICIARY_AREA_CARDS = [
  {
    id: 'beneficiary-owned-area',
    label: 'लाभधारकांचे मालकीचे क्षेत्र',
    value: '791',
    icon: LandPlot,
    surfaceClass: 'bg-[#FAF8EF] border-[#07552B]/15',
    labelClass: 'text-[#238B45]',
  },
  {
    id: 'beneficiary-cultivable-area',
    label: 'लाभधारकाचे लागवडी लायक क्षेत्र',
    value: '751',
    icon: Sprout,
    surfaceClass: 'bg-[#EAF5E5]/75 border-[#07552B]/20',
    labelClass: 'text-[#07552B]',
  },
] as const;

export function BeneficiaryAreaSection() {
  return (
    <section
      id="beneficiary-area"
      aria-labelledby="beneficiary-area-heading"
      className="py-12 sm:py-16 bg-gradient-to-b from-[#FAF8EF] via-[#EAF5E5]/55 to-[#FAF8EF] border-t border-[#07552B]/15 scroll-mt-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <PopupReveal>
          <div className="relative rounded-3xl overflow-hidden border-2 border-[#07552B]/25 bg-white/90 backdrop-blur-md shadow-md">
            {/* Institutional Green Top Banner */}
            <div className="bg-gradient-to-r from-[#063D22] via-[#07552B] to-[#126B39] px-6 sm:px-9 py-6 sm:py-7 text-white">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <Sprout className="w-6 h-6 text-[#EAF5E5]" aria-hidden="true" />
                </div>
                <h2
                  id="beneficiary-area-heading"
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                >
                  लाभधारक क्षेत्र तपशील
                </h2>
              </div>
            </div>

            {/* Two Display-Only Information Cards */}
            <div className="p-6 sm:p-9">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                {BENEFICIARY_AREA_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.id}
                      className={`rounded-2xl border p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 ${card.surfaceClass}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className={`text-sm sm:text-base font-extrabold tracking-wide ${card.labelClass}`}>
                          {card.label}
                        </p>
                        <div className="w-10 h-10 rounded-xl bg-white/80 border border-[#07552B]/15 text-[#07552B] flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </div>
                      </div>
                      <p className="mt-4 text-3xl sm:text-4xl font-extrabold text-[#063D22] tracking-wider tabular-nums">
                        {card.value}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </PopupReveal>
      </div>
    </section>
  );
}
