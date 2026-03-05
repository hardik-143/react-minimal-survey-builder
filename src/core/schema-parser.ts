import type { SurveySchema, Page, Question } from "../types";

/**
 * Parses and validates a survey schema, returning a normalized version.
 * Ensures all required fields exist and applies defaults.
 */
export function parseSchema(schema: SurveySchema): SurveySchema {
  if (!schema || typeof schema !== "object") {
    throw new SurveySchemaError("Schema must be a valid object");
  }
  if (!schema.id || typeof schema.id !== "string") {
    throw new SurveySchemaError('Schema must have a string "id"');
  }
  if (!Array.isArray(schema.pages) || schema.pages.length === 0) {
    throw new SurveySchemaError("Schema must have at least one page");
  }

  return {
    ...schema,
    title: schema.title ?? "",
    description: schema.description ?? "",
    pages: schema.pages.map(parsePage),
    settings: {
      showProgress: true,
      allowBack: true,
      validateOnPageChange: true,
      showQuestionNumbers: true,
      submitText: "Submit",
      nextText: "Next",
      prevText: "Previous",
      ...schema.settings,
    },
  };
}

function parsePage(page: Page, index: number): Page {
  if (!page.id) {
    throw new SurveySchemaError(`Page at index ${index} must have an "id"`);
  }
  if (!Array.isArray(page.questions)) {
    throw new SurveySchemaError(
      `Page "${page.id}" must have a "questions" array`,
    );
  }

  return {
    ...page,
    title: page.title ?? "",
    description: page.description ?? "",
    questions: page.questions.map((q, qi) => parseQuestion(q, qi, page.id)),
  };
}

function parseQuestion(
  question: Question,
  index: number,
  pageId: string,
): Question {
  if (!question.id) {
    throw new SurveySchemaError(
      `Question at index ${index} in page "${pageId}" must have an "id"`,
    );
  }
  if (!question.type) {
    throw new SurveySchemaError(
      `Question "${question.id}" in page "${pageId}" must have a "type"`,
    );
  }
  if (!question.label) {
    throw new SurveySchemaError(
      `Question "${question.id}" in page "${pageId}" must have a "label"`,
    );
  }

  return {
    required: false,
    ...question,
    options: question.options ?? [],
    validation: question.validation ?? [],
    meta: question.meta ?? {},
  };
}

/**
 * Extracts all questions from all pages in flat array form.
 */
export function getAllQuestions(schema: SurveySchema): Question[] {
  return schema.pages.flatMap((page) => page.questions);
}

/**
 * Finds a question by ID across all pages.
 */
export function findQuestion(
  schema: SurveySchema,
  questionId: string,
): {
  question: Question;
  page: Page;
  pageIndex: number;
  questionIndex: number;
} | null {
  for (let pi = 0; pi < schema.pages.length; pi++) {
    const page = schema.pages[pi];
    const qi = page.questions.findIndex((q) => q.id === questionId);
    if (qi !== -1) {
      return {
        question: page.questions[qi],
        page,
        pageIndex: pi,
        questionIndex: qi,
      };
    }
  }
  return null;
}

/**
 * Generates a unique ID for questions/pages.
 */
export function generateId(prefix = "item"): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// ─── Custom Error ──────────────────────────────────────────────
export class SurveySchemaError extends Error {
  constructor(message: string) {
    super(`[react-minimal-survey-builder] ${message}`);
    this.name = "SurveySchemaError";
  }
}
