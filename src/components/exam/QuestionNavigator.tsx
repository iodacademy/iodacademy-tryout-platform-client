import { CheckCircle2, CircleCheck, Flag, ChevronUp, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { ExamAnswers, ExamFlagged, ExamQuestion, SubtestInfo } from '@/store/examStore';

interface QuestionNavigatorProps {
  user: any;
  currentSubtestId: string | null;
  currentQuestionIndex: number;
  subtests: SubtestInfo[];
  questions: ExamQuestion[];
  answers: ExamAnswers;
  flagged: ExamFlagged;
  onSelectQuestion: (questionIndex: number) => void;
  onOpenSubmitDialog: () => void;
}

export default function QuestionNavigator({
  user,
  currentSubtestId,
  currentQuestionIndex,
  subtests,
  questions,
  answers,
  flagged,
  onSelectQuestion,
  onOpenSubmitDialog,
}: QuestionNavigatorProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const currentSubtest = subtests.find(s => s.id === currentSubtestId);
  const subtestQuestions = questions.filter(q => q.subtestId === currentSubtestId);
  
  let answeredCount = 0;
  let flaggedCount = 0;
  
  subtestQuestions.forEach(q => {
    if (answers[q.id] !== undefined) answeredCount++;
    if (flagged[q.id]) flaggedCount++;
  });

  return (
    <>
      <aside className="hidden lg:flex flex-col w-80 bg-white border-l border-slate-200 h-full overflow-hidden">
        {/* Desktop Content (Tetap Sama) */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-3">
            {user.photoURL || user.photoUrl ? (
              <img src={user.photoURL || user.photoUrl} alt="Profile" className="w-10 h-10 rounded-full object-cover shadow-sm shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
                {user.initials}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-bold text-slate-900 text-xs truncate uppercase tracking-tight">{user.nama}</p>
              <p className="text-[10px] font-medium text-slate-500 truncate">{user.email || 'Peserta Tryout'}</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <span className="w-1 h-3 bg-blue-600 rounded-full"></span>
            Nomor Soal
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {subtestQuestions.map((q, index) => {
              const isAnswered = answers[q.id] !== undefined;
              const isFlagged = flagged[q.id];
              const isCurrent = index === currentQuestionIndex;

              return (
                <button
                  key={q.id}
                  onClick={() => onSelectQuestion(index)}
                  className={`h-8 sm:h-10 rounded-lg text-[10px] sm:text-sm font-bold transition-all relative flex items-center justify-center ${
                    isCurrent 
                      ? 'bg-blue-700 text-white ring-2 ring-blue-700/30 ring-offset-1 z-10' 
                      : isFlagged
                        ? 'bg-amber-500 text-white hover:bg-amber-600'
                        : isAnswered
                          ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  {index + 1}
                  {isFlagged && isAnswered && (
                    <div className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-white rounded-full border border-amber-500" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="shrink-0 p-4 pb-8 border-t border-slate-100 bg-slate-50/30">
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mb-4">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-emerald-500" />
              <span className="text-[10px] font-medium text-slate-600 uppercase">Terjawab</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-amber-500" />
              <span className="text-[10px] font-medium text-slate-600 uppercase">Ragu-ragu</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-slate-200" />
              <span className="text-[10px] font-medium text-slate-600 uppercase">Belum isi</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-blue-700" />
              <span className="text-[10px] font-medium text-slate-600 uppercase">Aktif</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="py-1.5 rounded-lg bg-emerald-50 border border-emerald-100 text-center">
              <p className="text-sm font-black text-emerald-700 leading-none mb-0.5">{answeredCount}</p>
              <p className="text-[8px] font-bold text-emerald-600 uppercase tracking-tighter">Isi</p>
            </div>
            <div className="py-1.5 rounded-lg bg-amber-50 border border-amber-100 text-center">
              <p className="text-sm font-black text-amber-700 leading-none mb-0.5">{flaggedCount}</p>
              <p className="text-[8px] font-bold text-amber-600 uppercase tracking-tighter">Ragu</p>
            </div>
            <div className="py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-center">
              <p className="text-sm font-black text-slate-700 leading-none mb-0.5">{subtestQuestions.length - answeredCount}</p>
              <p className="text-[8px] font-bold text-slate-500 uppercase tracking-tighter">Kosong</p>
            </div>
          </div>

          <button
            onClick={onOpenSubmitDialog}
            className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-xs uppercase tracking-widest hover:bg-emerald-700 transition shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 group"
          >
            <CircleCheck className="w-4 h-4 group-hover:scale-110 transition-transform" />
            Akhiri Ujian
          </button>
        </div>
      </aside>

      {/* Mobile Toggleable Drawer */}
      <div 
        className={`lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-12px_24px_rgba(15,23,42,0.1)] transition-all duration-300 ease-in-out ${
          isExpanded ? 'max-h-[75vh]' : 'max-h-[60px]'
        } flex flex-col`}
      >
        {/* Drawer Handle / Header */}
        <div 
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-3 flex items-center justify-between cursor-pointer border-b border-slate-50 shrink-0"
        >
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-4 bg-blue-600 rounded-full" />
            <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">
              {isExpanded ? 'Navigasi Lengkap' : `Soal ${currentQuestionIndex + 1}/${subtestQuestions.length}`}
            </p>
          </div>
          <div className="flex items-center gap-3">
             {!isExpanded && (
               <div className="flex gap-1">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 flex items-center justify-center text-[7px] text-white font-bold">{answeredCount}</span>
                  <span className="w-3 h-3 rounded-full bg-amber-500 flex items-center justify-center text-[7px] text-white font-bold">{flaggedCount}</span>
               </div>
             )}
             {isExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
          </div>
        </div>

        <div className={`p-4 overflow-y-auto transition-opacity duration-300 ${isExpanded ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          <div className="grid grid-cols-6 gap-1.5 mb-6">
            {subtestQuestions.map((q, index) => {
              const isAnswered = answers[q.id] !== undefined;
              const isFlagged = flagged[q.id];
              const isCurrent = index === currentQuestionIndex;

              return (
                <button
                  key={q.id}
                  onClick={() => {
                    onSelectQuestion(index);
                    setIsExpanded(false);
                  }}
                  className={`h-10 rounded-lg text-xs font-bold transition-all flex items-center justify-center ${
                    isCurrent 
                      ? 'bg-blue-700 text-white' 
                      : isFlagged
                        ? 'bg-amber-500 text-white'
                        : isAnswered
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>

          {/* Status Legend - Mobile Full Mode */}
          <div className="grid grid-cols-2 gap-3 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-emerald-500" />
              <span className="text-[10px] font-bold text-slate-600 uppercase">Terjawab</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-amber-500" />
              <span className="text-[10px] font-bold text-slate-600 uppercase">Ragu-ragu</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-slate-200" />
              <span className="text-[10px] font-bold text-slate-600 uppercase">Belum isi</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-blue-700" />
              <span className="text-[10px] font-bold text-slate-600 uppercase">Aktif</span>
            </div>
          </div>

          <button
            onClick={onOpenSubmitDialog}
            className="w-full py-4 rounded-2xl bg-emerald-600 text-white font-bold text-xs uppercase tracking-widest shadow-xl shadow-emerald-600/20"
          >
            Akhiri Ujian Sekarang
          </button>
          <div className="h-4" />
        </div>
      </div>
    </>
  );
}