import type {
  SurveySchema,
  SurveyState,
  SurveyAnswers,
  SurveyOptions,
  AnswerValue,
  ValidationError,
  SurveyEvent,
  SurveyEventType,
  SurveyEventHandler,
} from "../types";
import { parseSchema, getAllQuestions } from "./schema-parser";
import { validatePage, validateSurvey } from "./validation-engine";
import { getVisibleQuestionIds } from "./condition-evaluator";

/**
 * Framework-agnostic survey state manager.
 * Manages answers, validation, visibility, and events.
 */
export class SurveyStateManager {
  private schema: SurveySchema;
  private state: SurveyState;
  private options: SurveyOptions;
  private listeners: Map<SurveyEventType, Set<SurveyEventHandler>>;
  private stateChangeCallbacks: Set<(state: SurveyState) => void>;

  constructor(schema: SurveySchema, options: SurveyOptions = {}) {
    this.schema = parseSchema(schema);
    this.options = options;
    this.listeners = new Map();
    this.stateChangeCallbacks = new Set();

    // Build initial answers from defaults and provided initial answers
    const initialAnswers = this.buildInitialAnswers(options.initialAnswers);
    const visibleQuestionIds = getVisibleQuestionIds(
      this.schema,
      initialAnswers,
    );

    this.state = {
      answers: initialAnswers,
      currentPageIndex: 0,
      errors: [],
      isValid: true,
      isSubmitted: false,
      visibleQuestionIds,
    };
  }

  // ─── Getters ───────────────────────────────────────────────
  getState(): SurveyState {
    return { ...this.state };
  }

  getSchema(): SurveySchema {
    return this.schema;
  }

  getAnswers(): SurveyAnswers {
    return { ...this.state.answers };
  }

  getCurrentPage() {
    return this.schema.pages[this.state.currentPageIndex] ?? null;
  }

  getCurrentPageIndex(): number {
    return this.state.currentPageIndex;
  }

  getTotalPages(): number {
    return this.schema.pages.length;
  }

  getErrors(): ValidationError[] {
    return [...this.state.errors];
  }

  isValid(): boolean {
    return this.state.isValid;
  }

  isSubmitted(): boolean {
    return this.state.isSubmitted;
  }

  getVisibleQuestionIds(): Set<string> {
    return new Set(this.state.visibleQuestionIds);
  }

  // ─── Actions ───────────────────────────────────────────────
  setAnswer(questionId: string, value: AnswerValue): void {
    const newAnswers = { ...this.state.answers, [questionId]: value };
    const visibleQuestionIds = getVisibleQuestionIds(this.schema, newAnswers);

    this.updateState({
      answers: newAnswers,
      visibleQuestionIds,
      // Clear errors for this question on change
      errors: this.state.errors.filter((e) => e.questionId !== questionId),
    });

    this.emit("answerChanged", { questionId, value, answers: newAnswers });
    this.options.onChange?.(newAnswers, questionId);
  }

  nextPage(): boolean {
    const { currentPageIndex } = this.state;
    const nextIndex = currentPageIndex + 1;

    if (nextIndex >= this.schema.pages.length) return false;

    // Validate current page if configured
    if (this.schema.settings?.validateOnPageChange) {
      const errors = validatePage(
        this.schema,
        currentPageIndex,
        this.state.answers,
        this.state.visibleQuestionIds,
      );
      if (errors.length > 0) {
        this.updateState({ errors, isValid: false });
        this.emit("validated", { errors, isValid: false });
        return false;
      }
    }

    this.updateState({
      currentPageIndex: nextIndex,
      errors: [],
    });
    this.emit("pageChanged", { pageIndex: nextIndex });
    this.options.onPageChange?.(nextIndex);
    return true;
  }

  prevPage(): boolean {
    const { currentPageIndex } = this.state;
    if (currentPageIndex <= 0) return false;
    if (!this.schema.settings?.allowBack) return false;

    const prevIndex = currentPageIndex - 1;
    this.updateState({ currentPageIndex: prevIndex, errors: [] });
    this.emit("pageChanged", { pageIndex: prevIndex });
    this.options.onPageChange?.(prevIndex);
    return true;
  }

  goToPage(pageIndex: number): boolean {
    if (pageIndex < 0 || pageIndex >= this.schema.pages.length) return false;
    this.updateState({ currentPageIndex: pageIndex, errors: [] });
    this.emit("pageChanged", { pageIndex });
    this.options.onPageChange?.(pageIndex);
    return true;
  }

  validate(): ValidationError[] {
    const errors = validateSurvey(
      this.schema,
      this.state.answers,
      this.state.visibleQuestionIds,
    );
    const isValid = errors.length === 0;
    this.updateState({ errors, isValid });
    this.emit("validated", { errors, isValid });
    this.options.onValidate?.(errors);
    return errors;
  }

  validateCurrentPage(): ValidationError[] {
    const errors = validatePage(
      this.schema,
      this.state.currentPageIndex,
      this.state.answers,
      this.state.visibleQuestionIds,
    );
    const isValid = errors.length === 0;
    this.updateState({ errors, isValid });
    this.emit("validated", { errors, isValid });
    return errors;
  }

  async submit(): Promise<{ success: boolean; errors: ValidationError[] }> {
    const errors = this.validate();
    if (errors.length > 0) {
      return { success: false, errors };
    }

    try {
      await this.options.onSubmit?.(this.state.answers);
      this.updateState({ isSubmitted: true });
      this.emit("submitted", { answers: this.state.answers });
      return { success: true, errors: [] };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            questionId: "__submit__",
            message:
              error instanceof Error ? error.message : "Submission failed",
            rule: "custom",
          },
        ],
      };
    }
  }

  reset(initialAnswers?: SurveyAnswers): void {
    const answers = this.buildInitialAnswers(
      initialAnswers ?? this.options.initialAnswers,
    );
    const visibleQuestionIds = getVisibleQuestionIds(this.schema, answers);

    this.updateState({
      answers,
      currentPageIndex: 0,
      errors: [],
      isValid: true,
      isSubmitted: false,
      visibleQuestionIds,
    });
  }

  // ─── Event System ─────────────────────────────────────────
  on(event: SurveyEventType, handler: SurveyEventHandler): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
    return () => this.listeners.get(event)?.delete(handler);
  }

  onStateChange(callback: (state: SurveyState) => void): () => void {
    this.stateChangeCallbacks.add(callback);
    return () => this.stateChangeCallbacks.delete(callback);
  }

  // ─── Internal ─────────────────────────────────────────────
  private updateState(partial: Partial<SurveyState>): void {
    this.state = { ...this.state, ...partial };
    this.stateChangeCallbacks.forEach((cb) => cb(this.getState()));
  }

  private emit(type: SurveyEventType, payload: unknown): void {
    const event: SurveyEvent = { type, payload, timestamp: Date.now() };
    this.listeners.get(type)?.forEach((handler) => handler(event));
  }

  private buildInitialAnswers(provided?: SurveyAnswers): SurveyAnswers {
    const answers: SurveyAnswers = {};

    // Apply default values from schema
    for (const question of getAllQuestions(this.schema)) {
      if (question.defaultValue !== undefined) {
        answers[question.id] = question.defaultValue;
      }
    }

    // Override with provided initial answers
    if (provided) {
      Object.assign(answers, provided);
    }

    return answers;
  }
}

/**
 * Factory function to create a survey state manager.
 */
export function createSurveyManager(
  schema: SurveySchema,
  options?: SurveyOptions,
): SurveyStateManager {
  return new SurveyStateManager(schema, options);
}
