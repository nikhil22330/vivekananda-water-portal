interface SansthaLogoProps {
  className?: string;
}

export function SansthaLogo({ className = 'w-11 h-11' }: SansthaLogoProps) {
  return (
    <div
      className={`${className} rounded-full overflow-hidden border-2 border-[#07552B]/25 bg-[#FAF8EF] shadow-xs shrink-0 flex items-center justify-center`}
    >
      <img
        src="/assets/aistudio/Screenshot_2026_1204_155631_9108920f.png"
        alt="स्वामी विवेकानंद पाणी वापर संस्था अधिकृत बोधचिन्ह"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover scale-105"
      />
    </div>
  );
}
