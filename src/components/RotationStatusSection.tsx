import { useEffect, useState } from 'react';
import { Calendar, Clock, Droplets } from 'lucide-react';
import { motion } from 'motion/react';
import { RotationSchedule } from '../types/application';
import {
  evaluateRotationStatus,
  formatCurrentIstClock,
  formatIstDateDisplay,
  formatIstTimeDisplay,
} from '../utils/rotationLogic';
import { EASE_PREMIUM, PopupReveal } from './MotionPrimitives';

interface RotationStatusSectionProps {
  schedule: RotationSchedule;
}

export function RotationStatusSection({ schedule }: RotationStatusSectionProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Automatically update rotation status & IST clock every second without page refresh
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const evaluation = evaluateRotationStatus(schedule, nowMs);
  const isActive = evaluation.isActive;
  const istClock = formatCurrentIstClock(new Date(nowMs));

  return (
    <section
      id="rotation-status"
      aria-labelledby="rotation-heading"
      className="py-10 sm:py-14 bg-[#FAF8EF] border-b border-[#07552B]/10 scroll-mt-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <PopupReveal className="text-center mb-8">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#07552B]">
            <Droplets className="w-4 h-4 text-[#238B45]" aria-hidden="true" />
            <span>थेट पाणी आवर्तन वेळापत्रक (IST)</span>
          </div>
          <h2
            id="rotation-heading"
            className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#063D22] tracking-tight"
          >
            रोटेशन (पाणी आवर्तन)
          </h2>
          <div className="mt-2.5 w-20 h-1 rounded-full bg-[#238B45] mx-auto" aria-hidden="true" />
        </PopupReveal>

        {/* Three Prominent Information Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {/* A. Rotation Status Indicator (Green glowing active / Red glowing inactive) */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.975, filter: 'blur(6px)' }}
            whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, ease: EASE_PREMIUM }}
            data-testid="rotation-status-card"
            data-rotation-state={evaluation.state}
            className={`rounded-2xl border p-6 sm:p-7 shadow-xs hover:shadow-md hover:-translate-y-0.5 flex flex-col justify-between transition-all duration-300 ${
              isActive
                ? 'bg-[#EAF5E5] border-[#238B45]/45'
                : 'bg-[#FEF2F2] border-[#E02020]/35'
            }`}
          >
            <div>
              <p
                className={`text-xs font-bold tracking-wide ${
                  isActive ? 'text-[#07552B]' : 'text-[#991B1B]'
                }`}
              >
                सध्याची पाणी आवर्तन स्थिती
              </p>

              <div className="mt-4 flex items-center gap-4">
                {/* Large Live Glowing Light Indicator */}
                <div className="relative flex items-center justify-center w-14 h-14 shrink-0">
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 rounded-full opacity-35 animate-ping ${
                      isActive ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className={`relative w-9 h-9 rounded-full border-2 border-white ${
                      isActive
                        ? 'bg-[#16A34A] shadow-[0_0_22px_6px_rgba(22,163,74,0.65)]'
                        : 'bg-[#DC2626] shadow-[0_0_22px_6px_rgba(220,38,38,0.6)]'
                    }`}
                  />
                </div>

                <div>
                  <p
                    role="status"
                    aria-live="polite"
                    className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
                      isActive ? 'text-[#063D22]' : 'text-[#991B1B]'
                    }`}
                  >
                    {evaluation.statusText}
                  </p>
                  <p
                    className={`mt-1 text-xs sm:text-sm font-medium ${
                      isActive ? 'text-[#07552B]/90' : 'text-[#991B1B]/85'
                    }`}
                  >
                    {isActive
                      ? 'कालव्यातून नियोजित वेळापत्रकानुसार पाणी वितरण सुरू आहे.'
                      : evaluation.isConfigured
                      ? 'सध्या नियोजित रोटेशन कालावधीबाहेर असल्याने आवर्तन बंद आहे.'
                      : 'अद्याप नवीन रोटेशन वेळापत्रक जाहीर केलेले नाही.'}
                  </p>
                </div>
              </div>
            </div>

            <div
              className={`mt-5 pt-3.5 border-t flex items-center justify-between gap-2 text-xs font-semibold tabular-nums ${
                isActive
                  ? 'border-[#238B45]/20 text-[#063D22]/80'
                  : 'border-[#E02020]/20 text-[#991B1B]/80'
              }`}
            >
              <span>भारतीय प्रमाणवेळ (IST)</span>
              <span>{istClock}</span>
            </div>
          </motion.div>

          {/* B. Rotation Start Date & Time */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.975, filter: 'blur(6px)' }}
            whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.08, ease: EASE_PREMIUM }}
            className="bg-white rounded-2xl border border-[#07552B]/15 p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2.5 text-[#07552B]">
                <div className="w-10 h-10 rounded-xl bg-[#EAF5E5] flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-extrabold text-[#063D22] leading-snug">
                  रोटेशन सोडण्याचा दिनांक व वेळ
                </h3>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#07552B]/10">
                  <span className="text-xs font-semibold text-[#202820]/65 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#238B45]" aria-hidden="true" />
                    दिनांक
                  </span>
                  <span className="text-base font-extrabold text-[#063D22] tabular-nums">
                    {formatIstDateDisplay(schedule.startDate)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#202820]/65 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#238B45]" aria-hidden="true" />
                    वेळ
                  </span>
                  <span className="text-base font-extrabold text-[#07552B] tabular-nums">
                    {schedule.startTime ? formatIstTimeDisplay(schedule.startTime) : '—'}
                  </span>
                </div>
              </div>
            </div>
            <p className="mt-4 text-xs text-[#202820]/65">
              आवर्तन सुरू होण्याची अधिकृत वेळ
            </p>
          </motion.div>

          {/* C. Rotation End Date & Time */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.975, filter: 'blur(6px)' }}
            whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.14, ease: EASE_PREMIUM }}
            className="bg-white rounded-2xl border border-[#07552B]/15 p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2.5 text-[#991B1B]">
                <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-[#E02020]" aria-hidden="true" />
                </div>
                <h3 className="text-base font-extrabold text-[#063D22] leading-snug">
                  रोटेशन बंद करण्याचा दिनांक व वेळ
                </h3>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#07552B]/10">
                  <span className="text-xs font-semibold text-[#202820]/65 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#E02020]" aria-hidden="true" />
                    दिनांक
                  </span>
                  <span className="text-base font-extrabold text-[#063D22] tabular-nums">
                    {formatIstDateDisplay(schedule.endDate)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#202820]/65 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#E02020]" aria-hidden="true" />
                    वेळ
                  </span>
                  <span className="text-base font-extrabold text-[#991B1B] tabular-nums">
                    {schedule.endTime ? formatIstTimeDisplay(schedule.endTime) : '—'}
                  </span>
                </div>
              </div>
            </div>
            <p className="mt-4 text-xs text-[#202820]/65">
              आवर्तन समाप्त होण्याची अधिकृत वेळ
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
