// ─── Base Option ───────────────────────────────────────────────
export interface Option {
  label: string;
  value: string;
}

// ─── Validation ────────────────────────────────────────────────
export type ValidationRuleType =
  | "required"
  | "minLength"
  | "maxLength"
  | "pattern"
  | "min"
  | "max"
  | "email"
  | "url"
  | "phone"
  | "time"
  | "custom";

export interface ValidationRule {
  type: ValidationRuleType;
  value?: string | number | RegExp;
  message?: string;
  /** Custom validator function (for 'custom' type) */
  validator?: (
    value: AnswerValue,
    question: Question,
    answers: SurveyAnswers,
  ) => boolean | string;
}

export interface ValidationError {
  questionId: string;
  message: string;
  rule: ValidationRuleType;
}

// ─── Question Types ────────────────────────────────────────────
export type BuiltInQuestionType =
  | "text"
  | "textarea"
  | "radio"
  | "checkbox"
  | "select"
  | "number"
  | "email"
  | "url"
  | "password"
  | "date"
  | "time"
  | "datetime"
  | "slider"
  | "phone"
  | "rating"
  | "boolean"
  | "file";

export type QuestionType = BuiltInQuestionType | (string & {});

// ─── Question ──────────────────────────────────────────────────
export interface Question {
  id: string;
  type: QuestionType;
  label: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: AnswerValue;
  options?: Option[];
  /** Number of stars for rating questions (default: 5) */
  rateCount?: number;
  /** Display mode for rating: 'stars' (default) or 'buttons' (numbered) */
  displayMode?: "stars" | "buttons";
  /** Label shown at the low end of a rating scale */
  minLabel?: string;
  /** Label shown at the high end of a rating scale */
  maxLabel?: string;
  /** Minimum value for slider (default: 0) */
  sliderMin?: number;
  /** Maximum value for slider (default: 100) */
  sliderMax?: number;
  /** Step increment for slider (default: 1) */
  sliderStep?: number;
  /** Whether to show the current slider value (default: true) */
  showValue?: boolean;
  /** Unit label displayed after slider value (e.g. "%", "px", "kg") */
  unit?: string;
  /** Country code for phone input (e.g. "US", "IN", "GB") */
  countryCode?: string;
  /** Time format: '12h' or '24h' (default: '24h') */
  timeFormat?: "12h" | "24h";
  /** Minimum time value (e.g. "09:00") */
  minTime?: string;
  /** Maximum time value (e.g. "17:00") */
  maxTime?: string;
  /** Minimum datetime value (e.g. "2024-01-01T00:00") */
  minDatetime?: string;
  /** Maximum datetime value (e.g. "2025-12-31T23:59") */
  maxDatetime?: string;
  /** Show a toggle button to reveal / conceal the password value (default: true) */
  passwordShowToggle?: boolean;
  /** Control style for boolean questions: 'radio' (default), 'switch', or 'checkbox' */
  controlType?: "radio" | "switch" | "checkbox";
  /** Hide the question label (useful for checkbox booleans where label doubles as checkbox text) */
  hideLabel?: boolean;
  // ─── File upload ──────────────────────────────────────────────
  /** Comma-separated MIME types or extensions accepted (e.g. "image/*,.pdf"). Passed directly to <input accept>. */
  accept?: string;
  /** Maximum number of files the user can select (default: 1). Values > 1 enable multi-select. */
  maxFiles?: number;
  /** Maximum size per individual file in bytes (e.g. 5 * 1024 * 1024 for 5 MB). */
  maxFileSize?: number;
  /** Maximum combined size of all selected files in bytes. */
  maxTotalSize?: number;
  validation?: ValidationRule[];
  /** Condition expression: e.g. "{q1} === 'yes'" */
  visibleIf?: string;
  /** Additional metadata for custom question types */
  meta?: Record<string, unknown>;
}

// ─── Page ──────────────────────────────────────────────────────
export interface Page {
  id: string;
  title?: string;
  description?: string;
  questions: Question[];
  visibleIf?: string;
}

// ─── Survey Schema ─────────────────────────────────────────────
export interface SurveySchema {
  id: string;
  title?: string;
  description?: string;
  pages: Page[];
  /** Settings for the survey behavior */
  settings?: SurveySettings;
}

export interface SurveySettings {
  /** Show progress bar */
  showProgress?: boolean;
  /** Allow going back to previous pages */
  allowBack?: boolean;
  /** Validate on each page change */
  validateOnPageChange?: boolean;
  /** Show question numbers */
  showQuestionNumbers?: boolean;
  /** Custom submit button text */
  submitText?: string;
  /** Custom next button text */
  nextText?: string;
  /** Custom previous button text */
  prevText?: string;
}

// ─── File Answer ──────────────────────────────────────────────
/** Metadata + raw File object stored for each selected file. The `file` property is session-only and not JSON-serialisable. */
export interface FileAnswer {
  /** Original filename */
  name: string;
  /** File size in bytes */
  size: number;
  /** MIME type */
  type: string;
  /** Last-modified timestamp (ms since epoch) */
  lastModified: number;
  /** The underlying File object – available during the browser session only */
  file: File;
}

// ─── Answers ───────────────────────────────────────────────────
export type AnswerValue =
  | string
  | string[]
  | number
  | boolean
  | FileAnswer[]
  | null
  | undefined;

export type SurveyAnswers = Record<string, AnswerValue>;

// ─── Events ────────────────────────────────────────────────────
export type SurveyEventType =
  | "answerChanged"
  | "pageChanged"
  | "validated"
  | "submitted"
  | "questionVisibilityChanged";

export interface SurveyEvent<T = unknown> {
  type: SurveyEventType;
  payload: T;
  timestamp: number;
}

export type SurveyEventHandler<T = unknown> = (event: SurveyEvent<T>) => void;

// ─── Survey State ──────────────────────────────────────────────
export interface SurveyState {
  answers: SurveyAnswers;
  currentPageIndex: number;
  errors: ValidationError[];
  isValid: boolean;
  isSubmitted: boolean;
  visibleQuestionIds: Set<string>;
}

// ─── Survey Options ────────────────────────────────────────────
export interface SurveyOptions {
  /** Initial answers */
  initialAnswers?: SurveyAnswers;
  /** Called when an answer changes */
  onChange?: (answers: SurveyAnswers, questionId: string) => void;
  /** Called on submit */
  onSubmit?: (answers: SurveyAnswers) => void | Promise<void>;
  /** Called on validation */
  onValidate?: (errors: ValidationError[]) => void;
  /** Called on page change */
  onPageChange?: (pageIndex: number) => void;
  /** Custom validators keyed by question ID. Return a string to signal an error, or null/undefined for valid. */
  validators?: Record<
    string,
    (
      value: AnswerValue,
      question: Question,
      answers: SurveyAnswers,
    ) => string | null
  >;
}

// ─── Component Overrides ───────────────────────────────────────
export type QuestionComponentProps<V = AnswerValue> = {
  question: Question;
  value: V;
  onChange: (value: V) => void;
  error?: string;
  disabled?: boolean;
  questionNumber?: number;
};

export type QuestionComponents = Partial<
  Record<QuestionType, React.ComponentType<QuestionComponentProps>>
>;

// ─── Plugin System ─────────────────────────────────────────────
export interface SurveyPlugin {
  name: string;
  /** Register custom question types */
  questionTypes?: Record<string, React.ComponentType<QuestionComponentProps>>;
  /** Extend validation */
  validators?: Record<
    string,
    (
      value: AnswerValue,
      question: Question,
      answers: SurveyAnswers,
    ) => string | null
  >;
  /** Middleware to intercept events */
  middleware?: (event: SurveyEvent, next: () => void) => void;
}

// ─── Builder Types ─────────────────────────────────────────────
export interface BuilderState {
  schema: SurveySchema;
  selectedQuestionId: string | null;
  selectedPageId: string | null;
  isDragging: boolean;
}

export type BuilderAction =
  | { type: "ADD_PAGE"; payload?: Partial<Page> }
  | { type: "REMOVE_PAGE"; payload: { pageId: string } }
  | { type: "UPDATE_PAGE"; payload: { pageId: string; updates: Partial<Page> } }
  | {
      type: "ADD_QUESTION";
      payload: { pageId: string; question?: Partial<Question> };
    }
  | { type: "REMOVE_QUESTION"; payload: { pageId: string; questionId: string } }
  | {
      type: "UPDATE_QUESTION";
      payload: {
        pageId: string;
        questionId: string;
        updates: Partial<Question>;
      };
    }
  | {
      type: "REORDER_QUESTIONS";
      payload: { pageId: string; fromIndex: number; toIndex: number };
    }
  | { type: "REORDER_PAGES"; payload: { fromIndex: number; toIndex: number } }
  | {
      type: "MOVE_QUESTION";
      payload: {
        fromPageId: string;
        toPageId: string;
        fromIndex: number;
        toIndex: number;
      };
    }
  | { type: "SELECT_QUESTION"; payload: { questionId: string | null } }
  | { type: "SELECT_PAGE"; payload: { pageId: string | null } }
  | { type: "SET_SCHEMA"; payload: SurveySchema }
  | { type: "SET_DRAGGING"; payload: boolean };
