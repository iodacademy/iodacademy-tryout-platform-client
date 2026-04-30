'use client';

import { AlertTriangle, ChevronLeft, ClipboardList, Clock, FileText, RotateCcw } from 'lucide-react';

interface ExamIntroProps {
  tryout: any;
  user: any;
  onStart: () => void;
  onExit: () => void;
}

export default function ExamIntro({ tryout, user, onStart, onExit }: ExamIntroProps) {
  const attemptCount = tryout.attemptCount ?? 0;
  const maxAttempts = tryout.maxAttempts ?? 1;
  const nextAttemptNumber = tryout.nextAttemptNumber ?? (attemptCount + 1);
  const isRetake = attemptCount > 0;

  // Bangun daftar subtes dari jenisTests (format admin)
  const subtestList: { id: string; name: string; questionCount: number; duration: number }[] = [];
  if (tryout.jenisTests) {
    tryout.jenisTests.forEach((jt: any) => {
      if (jt.hasSubtests && jt.subtests) {
        const numSubtests = jt.subtests.length || 1;
        // jt.durationMinutes adalah TOTAL durasi untuk jenis tes ini
        // Bagi rata ke setiap subtest
        const perSubtestDuration = jt.durationMinutes
          ? Math.round(jt.durationMinutes / numSubtests)
          : null;

        jt.subtests.forEach((st: any) => {
          subtestList.push({
            id: st.id,
            name: st.name,
            questionCount: st.questionCount || 0,
            duration: perSubtestDuration || st.durationMinutes || st.duration || 30,
          });
        });
      } else {
        subtestList.push({
          id: jt.id,
          name: jt.name,
          questionCount: jt.questionCount || 0,
          duration: jt.durationMinutes || jt.duration || 30,
        });
      }
    });
  }

  const totalQuestions = subtestList.reduce((a, s) => a + s.questionCount, 0);
  const totalDuration = subtestList.reduce((a, s) => a + s.duration, 0) ||
    tryout.scoringConfig?.duration || 120;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto p-4 md:p-8">
        <button onClick={onExit} className="text-sm text-slate-500 hover:text-slate-900 font-semibold flex items-center gap-2 mb-6">
          <ChevronLeft className="w-4 h-4" /> Kembali ke Paket Saya
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-700 to-blue-900 p-8 text-white relative overflow-hidden">
            <div className="absolute -top-8 -right-8 w-48 h-48 bg-white/5 rounded-full" />
            <div className="absolute bottom-0 right-1/4 w-32 h-32 bg-red-500/10 rounded-full translate-y-1/2" />
            <div className="relative">
              <p className="text-xs font-bold text-red-200 uppercase tracking-widest mb-2 flex items-center gap-2">
                <span className="w-6 h-0.5 bg-red-300" />
                {isRetake ? `Percobaan ke-${nextAttemptNumber}` : 'Simulasi CAT'}
              </p>
              <h1 className="text-2xl md:text-3xl font-bold leading-tight">{tryout.name || 'Tryout Mandiri'}</h1>
              {tryout.categoryName && (
                <p className="text-blue-200 text-sm mt-1">{tryout.categoryName}</p>
              )}
              
              {/* ID Paket untuk referensi laporan ke admin */}
              {tryout.shortPaketId && (
                <div className="mt-2 inline-flex items-center gap-1.5 bg-white/10 border border-white/20 rounded-lg px-2.5 py-1">
                  <span className="text-[10px] font-bold text-blue-200 uppercase tracking-widest">ID Soal:</span>
                  <span className="text-sm font-mono font-black text-white tracking-widest">#{tryout.shortPaketId}</span>
                </div>
              )}
              
              {/* Attempt indicator */}
              <div className="flex items-center gap-3 mt-4">
                <div className="flex gap-1.5">
                  {Array.from({ length: maxAttempts }).map((_, i) => (
                    <div
                      key={i}
                      className={`w-5 h-1.5 rounded-full ${i < attemptCount ? 'bg-white' : 'bg-white/30'}`}
                    />
                  ))}
                </div>
                <span className="text-xs font-semibold opacity-80">
                  {attemptCount}/{maxAttempts} attempt sudah digunakan
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 md:p-8">
            {/* Ringkasan Tryout */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 text-center">
                <FileText className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                <p className="text-xs text-blue-600 font-semibold uppercase tracking-wider">Total Soal</p>
                <p className="text-2xl font-extrabold text-blue-700 mt-1">
                  {totalQuestions || tryout.totalQuestions || '?'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-center">
                <Clock className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                <p className="text-xs text-amber-600 font-semibold uppercase tracking-wider">Total Waktu</p>
                <p className="text-2xl font-extrabold text-amber-700 mt-1">{totalDuration} menit</p>
              </div>
            </div>

            {/* Daftar Subtes */}
            {subtestList.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-3">Daftar Subtes</h3>
                <div className="space-y-2">
                  {subtestList.map((st, i) => (
                    <div key={st.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full bg-blue-700 text-white text-xs font-bold flex items-center justify-center">
                          {i + 1}
                        </div>
                        <span className="text-sm font-semibold text-slate-800">{st.name}</span>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-slate-500">
                        <span className="font-medium">{st.questionCount} soal</span>
                        <span className="font-medium">{st.duration} menit</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Petunjuk */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-900 mb-2">Petunjuk Pengerjaan</p>
                  <ul className="text-sm text-amber-800 space-y-1.5">
                    <li className="flex gap-2"><span>•</span> Timer berjalan per subtes — tidak bisa kembali ke subtes yang sudah habis waktunya</li>
                    <li className="flex gap-2"><span>•</span> Tandai soal yang ragu-ragu untuk ditinjau ulang sebelum submit</li>
                    <li className="flex gap-2"><span>•</span> Saat timer subtes habis, sistem otomatis pindah ke subtes berikutnya</li>
                    <li className="flex gap-2"><span>•</span> Pastikan koneksi internet stabil selama pengerjaan</li>
                    {isRetake && (
                      <li className="flex gap-2 font-semibold text-amber-900">
                        <span>•</span> Ini adalah percobaan ke-{nextAttemptNumber}. Skor terbaik dari semua percobaan yang tersimpan.
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </div>

            {/* Peringatan Sistem Fullscreen */}
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-red-900 mb-2">⚠️ Perhatian: Mode Layar Penuh Wajib</p>
                  <ul className="text-sm text-red-800 space-y-1.5">
                    <li className="flex gap-2"><span>•</span> Ujian <b>wajib dikerjakan dalam mode Layar Penuh</b> (Fullscreen) demi menjaga integritas.</li>
                    <li className="flex gap-2"><span>•</span> Jika kamu keluar dari mode Layar Penuh, sistem akan mencatat sebagai <b>pelanggaran</b>.</li>
                    <li className="flex gap-2 font-bold text-red-900"><span>•</span> Setelah <b>2 kali pelanggaran</b>, ujian akan <b>disubmit otomatis</b> dengan jawaban yang sudah kamu isi.</li>
                    <li className="flex gap-2"><span>•</span> Jika ada kendala teknis, segera hubungi pengawas.</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Info Peserta */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200 mb-6">
              <div className="flex items-center gap-3">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.nama} className="w-10 h-10 rounded-full object-cover shadow-sm border border-slate-200" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-blue-700 text-white flex items-center justify-center font-bold text-sm">
                    {user.initials}
                  </div>
                )}
                <div>
                  <p className="font-bold text-slate-900 text-sm">{user.nama}</p>
                  <p className="text-xs text-slate-500">{user.email || user.unit || 'Peserta Tryout'}</p>
                </div>
              </div>
            </div>

            {/* CTA */}
            <div className="flex gap-3">
              <button
                onClick={onExit}
                className="flex-1 py-3.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition"
              >
                Batal
              </button>
              <button
                onClick={onStart}
                className="flex-[2] py-3.5 rounded-xl bg-blue-700 text-white font-bold text-sm hover:bg-blue-800 transition shadow-md shadow-blue-700/20 flex items-center justify-center gap-2"
              >
                {isRetake ? <RotateCcw className="w-4 h-4" /> : <ClipboardList className="w-4 h-4" />}
                {isRetake ? `Mulai Percobaan ke-${nextAttemptNumber}` : 'Mulai Mengerjakan'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}