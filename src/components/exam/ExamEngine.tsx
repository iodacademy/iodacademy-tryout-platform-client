'use client';

import { useEffect, useState, useRef } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Flag,
  Maximize2,
  ShieldAlert,
} from 'lucide-react';
import type { DemoUser } from '@/data/dummy';
import { useExamStore } from '@/store/examStore';
import QuestionNavigator from './QuestionNavigator';
import SubtestTabs from './SubtestTabs';
import Image from 'next/image';

import Swal from 'sweetalert2';
import { escapeHtml } from '@/lib/swal';
import { saveTryoutProgress } from '@/lib/firebase/userService';
import { isIOSOrSafari } from '@/lib/firebase/firebaseClient';

interface ExamEngineProps {
  uid: string;
  tryout: any;
  user: DemoUser;
  onSubmit: () => void;
  onExit: () => void;
}

// Batas pelanggaran fullscreen sebelum auto-submit
const MAX_FULLSCREEN_VIOLATIONS = 2;

export default function ExamEngine({ uid, tryout, user, onSubmit, onExit }: ExamEngineProps) {
  const {
    questions,
    subtests,
    answers,
    flagged,
    timeLeft,
    phase,
    sessionId,
    currentSubtestId,
    currentQuestionIndex,
    selectAnswer,
    toggleFlag,
    goNext,
    goPrev,
    setCurrentSubtest,
    setCurrentQuestionIndex,
    tickTime,
  } = useExamStore();

  const info = subtests.find(s => s.id === currentSubtestId);
  const subtestQuestions = questions.filter(q => q.subtestId === currentSubtestId);
  const question = subtestQuestions[currentQuestionIndex];

  const totalAnsweredAll = Object.keys(answers).length;
  const [showFullscreenWarning, setShowFullscreenWarning] = useState(false);

  // Violation counter — setiap kali keluar fullscreen dihitung
  const [violationCount, setViolationCount] = useState(0);
  const violationCountRef = useRef(0); // Ref untuk akses di dalam event listener
  const initialTimeLeftRef = useRef(0);

  useEffect(() => {
    if (sessionId && timeLeft > 0 && initialTimeLeftRef.current === 0) {
      initialTimeLeftRef.current = timeLeft;
    }
  }, [sessionId, timeLeft]);

  // Deteksi iOS — iPhone tidak mendukung Fullscreen API sama sekali
  const isIOS = typeof window !== 'undefined' ? isIOSOrSafari() : false;

  // Monitor Fullscreen (Kiosk Mode) — Hanya untuk NON-iOS
  useEffect(() => {
    if (isIOS) {
      // iOS tidak support Fullscreen API, langsung set false agar tidak ada overlay
      setShowFullscreenWarning(false);
      return;
    }

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        // Peserta keluar dari fullscreen
        const newCount = violationCountRef.current + 1;
        violationCountRef.current = newCount;
        setViolationCount(newCount);
        setShowFullscreenWarning(true);

        // Jika sudah melebihi batas pelanggaran, langsung auto-submit
        if (newCount > MAX_FULLSCREEN_VIOLATIONS) {
          Swal.fire({
            title: '⚠️ Ujian Dihentikan Otomatis',
            html: `
              <p style="font-size: 14px; color: #475569; margin-bottom: 12px;">
                Kamu telah keluar dari mode layar penuh sebanyak <b>${newCount} kali</b>.
              </p>
              <p style="font-size: 14px; color: #ef4444; font-weight: bold;">
                Ujian akan disubmit otomatis sekarang karena melebihi batas pelanggaran.
              </p>
            `,
            icon: 'error',
            confirmButtonText: 'OK, Submit Sekarang',
            confirmButtonColor: '#ef4444',
            allowOutsideClick: false,
            allowEscapeKey: false,
          }).then(() => {
            if (document.fullscreenElement) {
              document.exitFullscreen().catch(() => {});
            }
            onSubmit();
          });
        }
      } else {
        setShowFullscreenWarning(false);
      }
    };

    // Cek awal — jika tidak dalam fullscreen, tampilkan warning
    if (!document.fullscreenElement) {
      setShowFullscreenWarning(true);
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [isIOS, onSubmit]);

  const enterFullscreen = () => {
    const element = document.documentElement;
    if (element.requestFullscreen) {
      element.requestFullscreen().catch(() => {});
    }
  };

  const totalQuestionsAll = questions.length;

  const handleExit = async () => {
    const result = await Swal.fire({
      title: 'Keluar dari Ujian?',
      text: 'Progress Anda akan hilang dan tryout ini tidak akan dinilai. Apakah Anda yakin ingin keluar?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Keluar',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
    });

    if (result.isConfirmed) {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      onExit();
    }
  };

  const handleSubmit = async () => {
    const subtestSummaryHtml = subtests.map((subtest) => {
      const stQuestions = questions.filter(q => q.subtestId === subtest.id);
      const total = stQuestions.length;
      const answered = stQuestions.filter(q => answers[q.id] !== undefined).length;
      const isComplete = answered === total && total > 0;
      
      return `
        <div style="padding: 12px; border-radius: 12px; background: #f8fafc; border: 1px solid #e2e8f0; text-align: center;">
          <p style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">${escapeHtml(subtest.name)}</p>
          <p style="font-size: 18px; font-weight: 800; color: ${isComplete ? '#059669' : '#d97706'}; margin: 0;">${answered}/${total}</p>
        </div>
      `;
    }).join('');

    const unassignedCount = (questions.length) - Object.keys(answers).length;
    const warningHtml = unassignedCount > 0 ? `
      <div style="margin-top: 16px; padding: 12px; border-radius: 12px; background: #fffbeb; border: 1px solid #fde68a; display: flex; gap: 8px; align-items: start; text-align: left;">
        <span style="color: #d97706; font-weight: bold;">⚠️</span>
        <p style="font-size: 12px; color: #92400e; margin: 0;">
          Masih ada <b>${unassignedCount} soal</b> yang belum dijawab. Soal kosong otomatis bernilai 0.
        </p>
      </div>
    ` : '';

    const result = await Swal.fire({
      title: 'Selesaikan Ujian?',
      html: `
        <div style="text-align: left;">
          <p style="font-size: 14px; color: #475569; margin-bottom: 20px;">Anda akan mengakhiri ujian dan nilai akan dihitung otomatis. Tindakan ini tidak dapat dibatalkan.</p>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;">
            ${subtestSummaryHtml}
          </div>
          ${warningHtml}
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, Submit Sekarang',
      cancelButtonText: 'Kembali',
      confirmButtonColor: '#059669',
      cancelButtonColor: '#64748b',
      width: '500px'
    });

    if (result.isConfirmed) {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      onSubmit();
    }
  };

  // 1. Timer & Auto-Submit
  useEffect(() => {
    if (phase === 'exam' && timeLeft <= 0) {
      onSubmit();
      return;
    }

    if (phase !== 'exam') return;

    const intervalId = window.setInterval(() => {
      tickTime();
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [onSubmit, tickTime, timeLeft, phase]);

  // 2. 5-Minute Warning
  useEffect(() => {
    if (phase === 'exam' && timeLeft === 300) {
      Swal.fire({
        title: 'Waktu Sisa 5 Menit!',
        text: 'Segera periksa kembali jawaban Anda.',
        icon: 'warning',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 5000,
        timerProgressBar: true,
      });
    }
  }, [timeLeft, phase]);

  // 3. Auto-Save every 30 Seconds
  useEffect(() => {
    if (phase !== 'exam' || !sessionId || !uid) return;

    if (timeLeft > 0 && timeLeft % 30 === 0) {
      const explicitMinutes = Number(tryout?.durationMinutes || tryout?.scoringConfig?.duration || 0);
      const subtestMinutes = subtests.reduce((total, st) => total + (Number(st.duration) || 0), 0);
      const durationSeconds =
        explicitMinutes > 0
          ? explicitMinutes * 60
          : subtestMinutes > 0
            ? subtestMinutes * 60
            : initialTimeLeftRef.current;
      const timeUsedSeconds = durationSeconds > 0 ? Math.max(0, durationSeconds - timeLeft) : 0;
      
      saveTryoutProgress({
        uid,
        sessionId,
        answers,
        timeUsedSeconds,
      }).catch(err => console.error("Auto-save failed:", err));
    }
  }, [timeLeft, phase, sessionId, uid, answers, subtests, tryout?.durationMinutes, tryout?.scoringConfig?.duration]);

  if (questions.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6">
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Tidak Ada Soal</h2>
        <p className="text-slate-500 text-center max-w-sm mb-6">
          Paket soal ini sepertinya kosong. Silakan hubungi admin atau kembali ke dashboard.
        </p>
        <button onClick={onExit} className="px-6 py-2.5 bg-blue-700 text-white rounded-xl font-bold">
          Kembali ke Dashboard
        </button>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6">
        <div className="w-10 h-10 border-4 border-blue-700 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-slate-600 font-medium text-center">
          Menyiapkan soal untuk subtes: <span className="font-bold">{info?.name || currentSubtestId}</span>...
          <br />
          <span className="text-xs text-slate-400 mt-2 block">
            (Jika ini memakan waktu lama, pastikan subtes memiliki soal yang sesuai)
          </span>
        </p>
        <button onClick={onExit} className="mt-8 text-sm font-bold text-blue-700">
          Kembali
        </button>
      </div>
    );
  }

  const isFirstQuestion = currentSubtestId === subtests[0]?.id && currentQuestionIndex === 0;
  const isLastQuestion = currentSubtestId === subtests[subtests.length - 1]?.id && currentQuestionIndex === subtestQuestions.length - 1;

  return (
    <div className="h-[100dvh] bg-slate-50 flex flex-col overflow-hidden">
      <SubtestTabs
        tryout={tryout}
        user={user}
        timeLeft={timeLeft}
        currentSubtestId={currentSubtestId}
        answers={answers}
        subtests={subtests}
        questions={questions}
        totalAnsweredAll={totalAnsweredAll}
        totalQuestionsAll={totalQuestionsAll}
        onSelectSubtest={setCurrentSubtest}
        onOpenExitDialog={handleExit}
      />

      <div className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 overflow-y-auto p-4 lg:p-8 pb-48 lg:pb-8">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    info?.color === 'blue'
                      ? 'bg-blue-100 text-blue-700'
                      : info?.color === 'emerald'
                        ? 'bg-emerald-100 text-emerald-600'
                        : 'bg-amber-100 text-amber-600'
                  }`}
                >
                  {info?.name}
                </div>
                {flagged[question.id] && (
                  <div className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-600 text-xs font-bold inline-flex items-center gap-1.5">
                    <Flag className="w-3 h-3 fill-amber-600" /> Ditandai Ragu-ragu
                  </div>
                )}
              </div>
              <p className="text-sm font-medium text-slate-500">
                Soal <span className="text-slate-900 font-bold">{currentQuestionIndex + 1}</span> dari {subtestQuestions.length}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 md:p-10 shadow-sm">
              {/* Masalah 5: Ganti font-semibold → font-normal agar teks soal tidak semua bold */}
              <p className="text-base sm:text-lg md:text-xl text-slate-900 leading-relaxed font-normal mb-5 sm:mb-6 whitespace-pre-line tracking-tight">{question.text}</p>
              
              {question.images && question.images.length > 0 && (
                <div className="mb-6 space-y-4 flex flex-col items-center">
                  {question.images.map((imgUrl, idx) => (
                    <div key={idx} className="relative w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-slate-50 flex justify-center">
                      <Image 
                        src={imgUrl} 
                        alt={`Soal ${currentQuestionIndex + 1}`} 
                        width={800}
                        height={500}
                        className="max-h-[300px] sm:max-h-[500px] w-auto object-contain"
                        priority={idx === 0}
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3 sm:space-y-3">
                {question.options.map((option, index) => {
                  const isSelected = answers[question.id] === index;
                  const letter = String.fromCharCode(65 + index);

                  const optionImageUrl = (option as any).imageUrl || (option as any).image || (option as any).url || (option as any).externalUrl;

                  return (
                    <button
                      key={index}
                      onClick={() => selectAnswer(question.id, index)}
                      className={`w-full text-left p-3 sm:p-4 rounded-xl border-2 transition-all flex items-center gap-3 sm:gap-4 group ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50 shadow-sm shadow-blue-600/10'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center font-bold text-xs sm:text-sm shrink-0 transition ${
                          isSelected ? 'bg-blue-700 text-white shadow-lg shadow-blue-500/30' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'
                        }`}
                      >
                        {letter}
                      </div>
                      <div className={`text-sm sm:text-base leading-relaxed text-left flex-1 ${isSelected ? 'text-slate-900 font-semibold' : 'text-slate-700 font-normal'}`}>
                        {option.text && <p className="whitespace-pre-line">{option.text}</p>}
                        {optionImageUrl && (
                          <div className="mt-4 relative max-w-full overflow-hidden rounded-lg border border-slate-200 bg-white flex justify-start">
                            <Image 
                              src={optionImageUrl} 
                              alt={`Opsi ${letter}`} 
                              width={400}
                              height={250}
                              className="max-h-[200px] w-auto object-contain"
                            />
                          </div>
                        )}
                      </div>
                      {isSelected && <CheckCircle2 className="w-6 h-6 text-blue-700 shrink-0 mt-2 ml-auto" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Desktop Navigation (Hidden on Mobile) */}
            <div className="hidden lg:flex sticky bottom-0 z-20 bg-slate-50/95 backdrop-blur-sm mt-6 -mx-2 px-2 py-4 border-t border-slate-200/50 items-center justify-between gap-3 shadow-[0_-15px_15px_-10px_rgba(248,250,252,1)] rounded-t-3xl">
              <button
                onClick={() => toggleFlag(question.id)}
                className={`px-5 py-3 rounded-xl font-bold text-sm transition inline-flex items-center gap-2 ${
                  flagged[question.id]
                    ? 'bg-amber-500 text-white hover:bg-amber-600 shadow-md shadow-amber-500/20'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:shadow-sm'
                }`}
              >
                <Flag className={`w-4 h-4 ${flagged[question.id] ? 'fill-white' : ''}`} />
                {flagged[question.id] ? 'Hapus Tanda' : 'Ragu-ragu'}
              </button>

              <div className="flex items-center gap-3">
                <button
                  onClick={goPrev}
                  disabled={isFirstQuestion}
                  className="px-5 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-sm hover:bg-slate-50 hover:shadow-sm transition disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
                >
                  <ChevronLeft className="w-4 h-4" /> Sebelumnya
                </button>
                {isLastQuestion ? (
                  <button
                    onClick={handleSubmit}
                    className="px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 transition shadow-md shadow-emerald-600/20 inline-flex items-center gap-1.5"
                  >
                    <CircleCheck className="w-4 h-4" /> Selesai & Submit
                  </button>
                ) : (
                  <button
                    onClick={goNext}
                    className="px-6 py-3 rounded-xl bg-blue-700 text-white font-bold text-sm hover:bg-blue-800 transition shadow-md shadow-blue-700/20 inline-flex items-center gap-1.5"
                  >
                    Selanjutnya <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Sticky Navigation Bar */}
        <div className="lg:hidden fixed bottom-[60px] inset-x-0 z-30 bg-white border-t border-slate-200 px-4 py-3 flex items-center justify-between gap-2 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
          <button
            onClick={() => toggleFlag(question.id)}
            className={`flex-1 h-11 rounded-xl font-bold text-xs transition inline-flex items-center justify-center gap-1.5 ${
              flagged[question.id]
                ? 'bg-amber-500 text-white'
                : 'bg-slate-50 border border-slate-200 text-slate-600'
            }`}
          >
            <Flag className={`w-3.5 h-3.5 ${flagged[question.id] ? 'fill-white' : ''}`} />
            {flagged[question.id] ? 'Hapus' : 'Ragu'}
          </button>

          <div className="flex-[2] flex items-center gap-2">
            <button
              onClick={goPrev}
              disabled={isFirstQuestion}
              className="flex-1 h-11 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs disabled:opacity-30 inline-flex items-center justify-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            {isLastQuestion ? (
              <button
                onClick={handleSubmit}
                className="flex-[1.5] h-11 rounded-xl bg-emerald-600 text-white font-bold text-xs inline-flex items-center justify-center gap-1"
              >
                Submit <CircleCheck className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={goNext}
                className="flex-[1.5] h-11 rounded-xl bg-blue-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>


        <QuestionNavigator
          user={user}
          currentSubtestId={currentSubtestId}
          currentQuestionIndex={currentQuestionIndex}
          subtests={subtests}
          questions={questions}
          answers={answers}
          flagged={flagged}
          onSelectQuestion={setCurrentQuestionIndex}
          onOpenSubmitDialog={handleSubmit}
        />
      </div>

      {/* ================================================================== */}
      {/* Fullscreen Warning Overlay (Kiosk Mode)                             */}
      {/* Hanya tampil di NON-iOS (iPhone tidak support Fullscreen API)       */}
      {/* ================================================================== */}
      {!isIOS && showFullscreenWarning && (
        <div className="fixed inset-0 z-[9999] bg-slate-900 flex flex-col items-center justify-center p-4 text-center animate-in fade-in duration-500">
          <div className="w-12 h-12 sm:w-20 sm:h-20 rounded-full bg-red-500/20 flex items-center justify-center mb-3 sm:mb-6 animate-pulse">
            <Maximize2 className="w-6 h-6 sm:w-10 sm:h-10 text-red-500" />
          </div>
          <h2 className="text-lg sm:text-2xl font-black text-white mb-1.5 sm:mb-2 tracking-tight uppercase">Mode Ujian Aktif</h2>
          <p className="text-slate-400 max-w-[240px] sm:max-w-md mb-3 sm:mb-5 text-[10px] sm:text-sm leading-relaxed">
            Demi integritas ujian, Anda wajib tetap berada dalam mode <span className="text-white font-bold">Layar Penuh</span>. 
          </p>

          {/* Tampilkan peringatan jika sudah pernah melanggar */}
          {violationCount > 0 && (
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl mb-4 sm:mb-6 text-xs sm:text-sm font-bold ${
              violationCount >= MAX_FULLSCREEN_VIOLATIONS 
                ? 'bg-red-500/30 text-red-300' 
                : 'bg-amber-500/20 text-amber-300'
            }`}>
              <ShieldAlert className="w-4 h-4" />
              Peringatan {violationCount}/{MAX_FULLSCREEN_VIOLATIONS} — {
                violationCount >= MAX_FULLSCREEN_VIOLATIONS 
                  ? 'Ujian akan auto-submit jika keluar lagi!' 
                  : `${MAX_FULLSCREEN_VIOLATIONS - violationCount} peringatan tersisa sebelum auto-submit`
              }
            </div>
          )}

          <button
            onClick={enterFullscreen}
            className="px-5 py-3 sm:px-8 sm:py-4 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-lg sm:rounded-2xl shadow-xl shadow-blue-600/30 transition-all active:scale-95 flex items-center gap-2 sm:gap-3 uppercase tracking-widest text-[9px] sm:text-sm"
          >
            <Maximize2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            Masuk Mode Ujian
          </button>
          
          <div className="mt-6 sm:mt-12 flex items-center gap-2 text-slate-500 text-[8px] sm:text-[10px] font-bold uppercase tracking-widest">
             <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-red-500 animate-ping" />
             Protected by IODA System
          </div>
        </div>
      )}
    </div>
  );
}