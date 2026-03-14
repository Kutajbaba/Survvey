export type QuestionType = 'multiple_choice' | 'short_text' | 'long_text' | 'rating' | 'yes_no';

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  required: boolean;
  options?: string[];
  maxRating?: number;
}

export interface Survey {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  createdAt: number;
  shareId: string;
}

export interface Answer {
  questionId: string;
  value: string | number;
}

export interface SurveyResponse {
  id: string;
  surveyId: string;
  answers: Record<string, Answer>;
  completedAt?: number;
  currentQuestionIndex: number;
}

// Shape returned from AI (before IDs are assigned)
export interface AIQuestion {
  type: QuestionType;
  text: string;
  required: boolean;
  options?: string[];
}

export interface AISurvey {
  title: string;
  description: string;
  questions: AIQuestion[];
}
