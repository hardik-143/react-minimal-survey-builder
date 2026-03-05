// ─── Types ──────────────────────────────────────────────────────
export type {
  SurveySchema,
  Page,
  Question,
  Option,
  QuestionType,
  BuiltInQuestionType,
  ValidationRule,
  ValidationRuleType,
  ValidationError,
  AnswerValue,
  SurveyAnswers,
  SurveyOptions,
  SurveySettings,
  SurveyState,
  SurveyEvent,
  SurveyEventType,
  SurveyEventHandler,
  QuestionComponentProps,
  QuestionComponents,
  SurveyPlugin,
  BuilderState,
  BuilderAction,
  FileAnswer,
} from "./types";

// ─── Core Engine ────────────────────────────────────────────────
export {
  parseSchema,
  getAllQuestions,
  findQuestion,
  generateId,
  SurveySchemaError,
} from "./core/schema-parser";

export {
  validateQuestion,
  validatePage,
  validateSurvey,
} from "./core/validation-engine";

export {
  evaluateCondition,
  getVisibleQuestionIds,
  getVisiblePages,
  getVisibleQuestionsForPage,
} from "./core/condition-evaluator";

export { SurveyStateManager, createSurveyManager } from "./core/state-manager";

// ─── React Hook ─────────────────────────────────────────────────
export { useSurvey } from "./react/useSurvey";
export type { UseSurveyReturn } from "./react/useSurvey";

// ─── React Components ───────────────────────────────────────────
export { SurveyRenderer } from "./react/SurveyRenderer";
export type { SurveyRendererProps } from "./react/SurveyRenderer";

export { QuestionRenderer, DEFAULT_COMPONENTS } from "./react/QuestionRenderer";
export type { QuestionRendererProps } from "./react/QuestionRenderer";

// ─── Builder ────────────────────────────────────────────────────
export { SurveyBuilder } from "./builder/SurveyBuilder";
export type { SurveyBuilderProps } from "./builder/SurveyBuilder";

export { QuestionEditor } from "./builder/QuestionEditor";
export type { QuestionEditorProps } from "./builder/QuestionEditor";

export {
  builderReducer,
  createInitialBuilderState,
} from "./builder/builder-reducer";
