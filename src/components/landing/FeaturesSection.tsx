import { MonitorPlay, FileText, LineChart, Target, Zap, Medal } from 'lucide-react';

const features = [
  {
    icon: <MonitorPlay className="w-6 h-6 text-blue-600" />,
    title: 'Sistem CAT Asli BKN',
    description: 'Antarmuka ujian dan timer dibuat sangat mirip dengan tes aslinya, sehingga kamu terbiasa dengan tekanan waktu ujian sebenarnya.',
    bg: 'bg-blue-50',
    border: 'border-blue-100',
  },
  {
    icon: <FileText className="w-6 h-6 text-purple-600" />,
    title: 'Pembahasan Komprehensif',
    description: 'Setiap soal dilengkapi dengan penjelasan detail dan trik penyelesaian cepat untuk membantumu memahami inti materi.',
    bg: 'bg-purple-50',
    border: 'border-purple-100',
  },
  {
    icon: <LineChart className="w-6 h-6 text-emerald-600" />,
    title: 'Analitik Real-time',
    description: 'Pantau grafik perkembangan skormu di setiap paket. Ketahui kelemahanmu di subtes tertentu untuk evaluasi yang lebih tepat sasaran.',
    bg: 'bg-emerald-50',
    border: 'border-emerald-100',
  },
  {
    icon: <Target className="w-6 h-6 text-rose-600" />,
    title: 'Target Passing Grade',
    description: 'Sistem skor dirancang mengacu pada standar kelulusan resmi. Evaluasi langsung apakah nilaimu sudah menembus target minimum.',
    bg: 'bg-rose-50',
    border: 'border-rose-100',
  },
  {
    icon: <Zap className="w-6 h-6 text-amber-600" />,
    title: 'Kecepatan Sistem Optimal',
    description: 'Server dan database didesain untuk menangani ribuan peserta secara simultan tanpa khawatir lag atau error di tengah ujian.',
    bg: 'bg-amber-50',
    border: 'border-amber-100',
  },
  {
    icon: <Medal className="w-6 h-6 text-cyan-600" />,
    title: 'Materi Update 2026',
    description: 'Soal disusun oleh tenaga ahli yang mengacu pada kisi-kisi terbaru dan prediksi terakurat ujian tahun ini.',
    bg: 'bg-cyan-50',
    border: 'border-cyan-100',
  },
];

export default function FeaturesSection() {
  return (
    <section className="py-20 md:py-32 bg-white" id="features">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16 md:mb-24">
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">
            Mengapa Harus Memilih TryoutIn?
          </h2>
          <p className="text-slate-500 text-base md:text-lg">
            Kami menyediakan alat tempur terbaik untuk memastikan kamu siap menghadapi segala jenis tes berbasis komputer.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {features.map((feat, idx) => (
            <div 
              key={idx}
              className="group p-8 rounded-3xl bg-white border border-slate-100 shadow-xl shadow-slate-200/20 hover:shadow-2xl hover:shadow-slate-300/40 hover:-translate-y-2 transition-all duration-300 flex flex-col items-start"
            >
              <div className={`w-14 h-14 rounded-2xl ${feat.bg} ${feat.border} border flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                {feat.icon}
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">{feat.title}</h3>
              <p className="text-slate-500 leading-relaxed text-sm md:text-base">
                {feat.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
