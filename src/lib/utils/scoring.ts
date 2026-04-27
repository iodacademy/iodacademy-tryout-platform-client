import {
  SUBTEST_ORDER,
  type QuestionMap,
  type SubtestInfoMap,
  type SubtestKey,
} from '@/data/dummy';

export type ScoringAnswers = Record<SubtestKey, number[]>;

export interface ExamSubtestResult {
  raw: number;
  max: number;
  answered: number;
  total: number;
  correct: number | null;
  percent: number;
  passed: boolean;
  passingScore: number;
}

export interface ExamResults {
  subtests: Record<SubtestKey, ExamSubtestResult>;
  totalRaw: number;
  totalMax: number;
  totalPercent: number;
  allPassed: boolean;
}

export function calculateScore(
  answers: ScoringAnswers,
  questions: QuestionMap,
  subtestInfo: SubtestInfoMap,
): ExamResults {
  const results = {} as Record<SubtestKey, ExamSubtestResult>;
  let totalRawScore = 0;
  let totalMaxScore = 0;

  SUBTEST_ORDER.forEach((subtest) => {
    const subtestQuestions = questions[subtest];
    const subtestAnswers = answers[subtest];
    const max = subtestQuestions.length * subtestInfo[subtest].maxPerQ;
    let raw = 0;
    let correct = 0;
    let answered = 0;

    subtestQuestions.forEach((question, index) => {
      const answer = (subtestAnswers as any)[index];
      if (answer === undefined) {
        return;
      }

      answered += 1;

      if ('scores' in question && Array.isArray(question.scores)) {
        raw += (question.scores as any[])[answer] ?? 0;
        return;
      }

      if (answer === question.correct) {
        raw += subtestInfo[subtest].maxPerQ;
        correct += 1;
      }
    });

    results[subtest] = {
      raw,
      max,
      answered,
      total: subtestQuestions.length,
      correct: subtest === 'TKP' ? null : correct,
      percent: Math.round((raw / max) * 100),
      passed: raw >= subtestInfo[subtest].passing,
      passingScore: subtestInfo[subtest].passing,
    };

    totalRawScore += raw;
    totalMaxScore += max;
  });

  return {
    subtests: results,
    totalRaw: totalRawScore,
    totalMax: totalMaxScore,
    totalPercent: Math.round((totalRawScore / totalMaxScore) * 100),
    allPassed: Object.values(results).every((result) => result.passed),
  };
}