import { useState, useEffect } from 'react';
import { Timer } from 'lucide-react';

export default function CountdownBlock({ config, theme }: any) {
  const targetDate = new Date(config.targetDate || Date.now() + 86400000).getTime();
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = targetDate - now;

      if (distance < 0) {
        clearInterval(interval);
        return;
      }

      setTimeLeft({
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((distance % (1000 * 60)) / 1000)
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  return (
    <section className="py-8 md:py-12 bg-slate-900 text-white border-y border-slate-800">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <div className="flex items-center justify-center gap-1.5 md:gap-2 text-slate-400 mb-3 md:mb-4 uppercase tracking-widest font-bold text-[10px] md:text-sm">
          <Timer className="w-4 h-4 md:w-5 md:h-5" />
          {config.title || "Waktu Terbatas"}
        </div>
        <h2 className="text-xl md:text-2xl lg:text-3xl font-bold mb-6 md:mb-8 px-2">{config.subtitle || "Promo akan segera berakhir!"}</h2>
        
        <div className="flex justify-center gap-3 sm:gap-6">
          {[
            { label: 'Hari', value: timeLeft.days },
            { label: 'Jam', value: timeLeft.hours },
            { label: 'Menit', value: timeLeft.minutes },
            { label: 'Detik', value: timeLeft.seconds }
          ].map((t, i) => (
            <div key={i} className="flex flex-col items-center">
              <div className={`w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-xl md:rounded-2xl ${theme.primary} flex items-center justify-center text-xl sm:text-2xl md:text-4xl font-black mb-1.5 md:mb-2 shadow-lg`}>
                {t.value.toString().padStart(2, '0')}
              </div>
              <span className="text-[10px] sm:text-xs md:text-sm text-slate-400 uppercase tracking-widest font-bold">{t.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
