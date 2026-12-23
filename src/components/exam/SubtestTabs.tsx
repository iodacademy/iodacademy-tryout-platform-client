'use client';

import { useEffect, useState } from 'react';
import { Clock, GraduationCap, X, Maximize2 } from 'lucide-react';
import type { ExamAnswers, ExamQuestion, SubtestInfo } from '@/store/examStore';
import Logo from '@/components/ui/Logo';
import { isIOSOrSafari } from '@/lib/firebase/firebaseClient';

interface SubtestTabsProps {
  tryout: any;
  user: any;
  timeLeft: number;
  currentSubtestId: string | null;
  answers: ExamAnswers;
  subtests: SubtestInfo[];
  questions: ExamQuestion[];
  totalAnsweredAll: number;
  totalQuestionsAll: number;
  onSelectSubtest: (subtestId: string) => void;
  onOpenExitDialog: () => void;
}

function formatTime(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600)
    .toString()
    .padStart(2, '0');
  const minutes = Math.floor((totalSeconds % 3600) / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

export default function SubtestTabs({
  tryout,
  user,
  timeLeft,
  currentSubtestId,
  answers,
  subtests,
  questions,
  totalAnsweredAll,
  totalQuestionsAll,
  onSelectSubtest,
  onOpenExitDialog,
}: SubtestTabsProps) {
  const [supportsFullscreen, setSupportsFullscreen] = useState(false);

  useEffect(() => {
    setSupportsFullscreen(
      !isIOSOrSafari() &&
      typeof document !== 'undefined' &&
      typeof document.documentElement?.requestFullscreen === 'function'
    );
  }, []);

  const handleToggleFullscreen = () => {
    if (!supportsFullscreen) return;
    if (!document.fullscreenElement) {
      Promise.resolve(document.documentElement.requestFullscreen()).catch(() => {});
    } else if (typeof document.exitFullscreen === 'function') {
      Promise.resolve(document.exitFullscreen()).catch(() => {});
    }
  };

  const timeWarning = timeLeft < 300;
  const timeDanger = timeLeft < 60;

  return (
    <header className="sticky top-0 bg-slate-900 text-white border-b border-blue-600 shadow-md z-50 shrink-0">
      <div className="px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left Section: Branding & Tryout Info */}
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2">
            <div className="flex flex-col justify-center">
              <p className="text-[7px] sm:text-[8px] font-bold text-blue-400 uppercase tracking-widest leading-none mb-1">CAT System</p>
              <Logo variant="white" className="w-24 sm:w-32 h-auto" />
            </div>
          </div>
          <div className="h-5 w-px bg-slate-700 hidden lg:block" />
          <div className="hidden lg:flex flex-col">
            <p className="text-[8px] uppercase tracking-widest text-slate-500 font-bold leading-none mb-0.5">Sedang Berlangsung:</p>
            <p className="text-xs font-bold text-slate-300 line-clamp-1 max-w-[200px] leading-none">{tryout.name}</p>
          </div>
        </div>

        {/* Right Section: User & Timer */}
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="text-right hidden md:flex flex-col">
            <p className="text-[8px] uppercase tracking-widest text-slate-500 font-bold leading-none mb-0.5">Peserta</p>
            <p className="text-xs font-bold text-white leading-none">{user.nama}</p>
          </div>

          <div
            className={`px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg border flex items-center gap-2 sm:gap-3 transition-all duration-500 ${
              timeDanger
                ? 'bg-red-500/10 border-red-500 text-red-500 animate-pulse'
                : timeWarning
                  ? 'bg-amber-500/10 border-amber-500 text-amber-500'
                  : 'bg-blue-600/10 border-blue-600 text-blue-400'
            }`}
          >
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <div className="flex flex-col">
              <p className="text-[6px] sm:text-[7px] uppercase tracking-widest font-bold leading-none mb-0.5">Sisa</p>
              <p className="text-sm sm:text-lg font-black leading-none font-mono tracking-tighter">{formatTime(timeLeft)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {supportsFullscreen && (
              <button
                onClick={handleToggleFullscreen}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-800 border border-slate-700 hover:bg-blue-600 hover:border-blue-500 transition-all flex items-center justify-center group shrink-0"
                title="Layar Penuh"
              >
                <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 group-hover:text-white transition-colors" />
              </button>
            )}

            <button
              onClick={onOpenExitDialog}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-800 border border-slate-700 hover:bg-red-600 hover:border-red-500 transition-all flex items-center justify-center group shrink-0"
              title="Keluar Ujian"
            >
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 group-hover:text-white transition-colors" />
            </button>
          </div>
        </div>
      </div>

      <div className="px-6 bg-slate-950/40 border-t border-slate-800 flex items-center gap-1 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-0.5">
          {subtests.map((subtest) => {
            const subtestQuestions = questions.filter(q => q.subtestId === subtest.id);
            const totalCount = subtestQuestions.length;
            let answerCount = 0;
            subtestQuestions.forEach(q => {
              if (answers[q.id] !== undefined) answerCount++;
            });
            const isActive = subtest.id === currentSubtestId;

            return (
              <button
                key={subtest.id}
                onClick={() => onSelectSubtest(subtest.id)}
                className={`px-3 sm:px-4 py-2 text-[9px] sm:text-[11px] font-bold uppercase tracking-wider transition relative whitespace-nowrap ${
                  isActive ? 'text-white bg-blue-600/20' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>{subtest.name}</span>
                  <span
                    className={`text-[9px] px-1 py-0.5 rounded-sm font-mono ${
                      answerCount === totalCount && totalCount > 0
                        ? 'bg-emerald-500 text-white'
                        : answerCount > 0
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {answerCount}/{totalCount}
                  </span>
                </div>
                {isActive && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 shadow-[0_-2px_8px_rgba(37,99,235,0.5)]" />}
              </button>
            );
          })}
        </div>

        <div className="ml-auto hidden sm:flex items-center gap-3 text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-4 border-l border-slate-800">
          <div className="flex items-center gap-1.5">
            <span>Progres:</span>
            <span className="text-blue-400 font-black">{totalAnsweredAll}/{totalQuestionsAll}</span>
          </div>
          <div className="w-20 h-1 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.5)]"
              style={{ width: `${(totalAnsweredAll / totalQuestionsAll) * 100}%` }}
            />
          </div>
        </div>
      </div>
    </header>
  );
}