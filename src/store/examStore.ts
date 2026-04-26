import { create } from 'zustand';

export type ExamPhase = 'intro' | 'exam';

// Struktur soal dari Firestore yang disederhanakan untuk store
export interface ExamQuestion {
  id: string;
  text: string;
  images?: string[];
  hasImage?: boolean;
  options: {
    text: string;
    imageUrl?: string;
    image?: string;
    url?: string;
    externalUrl?: string;
    score?: number;
    isCorrect?: boolean;
  }[];
  scoringType: string;
  subtestId: string;
  jenisTestId: string;
  correctIndex?: number | null;
  weightedScores?: number[] | null;
}

export interface SubtestInfo {
  id: string;
  name: string;
  color?: string;
  duration?: number;
}

// answers: { [questionId]: optionIndex }
export type ExamAnswers = Record<string, number>;
// flagged: { [questionId]: boolean }
export type ExamFlagged = Record<string, boolean>;

interface ExamStoreState {
  questions: ExamQuestion[];
  subtests: SubtestInfo[];
  answers: ExamAnswers;
  flagged: ExamFlagged;
  timeLeft: number;
  currentSubtestId: string | null;
  currentQuestionIndex: number;
  phase: ExamPhase;
  sessionId: string | null;
  
  // Actions
  initializeExam: (questions: ExamQuestion[], subtests: SubtestInfo[], durationSeconds: number, sessionId: string, startingSubtestId?: string | null) => void;
  selectAnswer: (questionId: string, optionIndex: number) => void;
  toggleFlag: (questionId: string) => void;
  goNext: () => void;
  goPrev: () => void;
  setCurrentSubtest: (subtestId: string) => void;
  setCurrentQuestionIndex: (index: number) => void;
  setPhase: (phase: ExamPhase) => void;
  tickTime: () => void;
  resetExam: () => void;
}

const createInitialState = () => ({
  questions: [],
  subtests: [],
  answers: {},
  flagged: {},
  timeLeft: 0,
  currentSubtestId: null,
  currentQuestionIndex: 0,
  phase: 'intro' as ExamPhase,
  sessionId: null,
});

export const useExamStore = create<ExamStoreState>((set, get) => ({
  ...createInitialState(),

  initializeExam: (questions, subtests, durationSeconds, sessionId, startingSubtestId) => {
    set({
      questions,
      subtests,
      timeLeft: durationSeconds,
      currentSubtestId: startingSubtestId || (subtests.length > 0 ? subtests[0].id : null),
      currentQuestionIndex: 0,
      phase: 'exam',
      sessionId,
      answers: {},
      flagged: {},
    });
  },

  selectAnswer: (questionId, optionIndex) =>
    set((state) => ({
      answers: {
        ...state.answers,
        [questionId]: optionIndex,
      },
    })),

  toggleFlag: (questionId) =>
    set((state) => ({
      flagged: {
        ...state.flagged,
        [questionId]: !state.flagged[questionId],
      },
    })),

  goNext: () => {
    const { currentSubtestId, currentQuestionIndex, questions, subtests } = get();
    const currentSubtestQuestions = questions.filter(q => q.subtestId === currentSubtestId);
    
    if (currentQuestionIndex < currentSubtestQuestions.length - 1) {
      set({ currentQuestionIndex: currentQuestionIndex + 1 });
    } else {
      // Go to next subtest
      const subtestIndex = subtests.findIndex(s => s.id === currentSubtestId);
      if (subtestIndex !== -1 && subtestIndex < subtests.length - 1) {
        set({
          currentSubtestId: subtests[subtestIndex + 1].id,
          currentQuestionIndex: 0,
        });
      }
    }
  },

  goPrev: () => {
    const { currentSubtestId, currentQuestionIndex, questions, subtests } = get();
    
    if (currentQuestionIndex > 0) {
      set({ currentQuestionIndex: currentQuestionIndex - 1 });
    } else {
      // Go to previous subtest
      const subtestIndex = subtests.findIndex(s => s.id === currentSubtestId);
      if (subtestIndex > 0) {
        const prevSubtestId = subtests[subtestIndex - 1].id;
        const prevSubtestQuestions = questions.filter(q => q.subtestId === prevSubtestId);
        set({
          currentSubtestId: prevSubtestId,
          currentQuestionIndex: Math.max(0, prevSubtestQuestions.length - 1),
        });
      }
    }
  },

  setCurrentSubtest: (subtestId) =>
    set({
      currentSubtestId: subtestId,
      currentQuestionIndex: 0,
    }),

  setCurrentQuestionIndex: (index) =>
    set({
      currentQuestionIndex: index,
    }),

  setPhase: (phase) =>
    set({ phase }),

  tickTime: () =>
    set((state) => ({
      timeLeft: Math.max(0, state.timeLeft - 1),
    })),

  resetExam: () =>
    set({
      ...createInitialState(),
    }),
}));