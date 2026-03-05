import type {
  BuilderState,
  BuilderAction,
  SurveySchema,
  Page,
  Question,
} from "../types";
import { generateId } from "../core/schema-parser";

export function createInitialBuilderState(schema?: SurveySchema): BuilderState {
  const defaultSchema: SurveySchema = schema ?? {
    id: generateId("survey"),
    title: "Untitled Survey",
    pages: [
      {
        id: generateId("page"),
        title: "Page 1",
        questions: [],
      },
    ],
  };

  return {
    schema: defaultSchema,
    selectedQuestionId: null,
    selectedPageId: defaultSchema.pages[0]?.id ?? null,
    isDragging: false,
  };
}

export function builderReducer(
  state: BuilderState,
  action: BuilderAction,
): BuilderState {
  switch (action.type) {
    case "SET_SCHEMA":
      return { ...state, schema: action.payload };

    case "ADD_PAGE": {
      const newPage: Page = {
        id: generateId("page"),
        title: `Page ${state.schema.pages.length + 1}`,
        questions: [],
        ...action.payload,
      };
      return {
        ...state,
        schema: {
          ...state.schema,
          pages: [...state.schema.pages, newPage],
        },
        selectedPageId: newPage.id,
      };
    }

    case "REMOVE_PAGE": {
      const filtered = state.schema.pages.filter(
        (p) => p.id !== action.payload.pageId,
      );
      if (filtered.length === 0) return state; // Must keep at least one page
      return {
        ...state,
        schema: { ...state.schema, pages: filtered },
        selectedPageId: filtered[0].id,
        selectedQuestionId: null,
      };
    }

    case "UPDATE_PAGE": {
      return {
        ...state,
        schema: {
          ...state.schema,
          pages: state.schema.pages.map((p) =>
            p.id === action.payload.pageId
              ? { ...p, ...action.payload.updates }
              : p,
          ),
        },
      };
    }

    case "ADD_QUESTION": {
      const newQuestion: Question = {
        id: generateId("q"),
        type: "text",
        label: "New Question",
        required: false,
        options: [],
        validation: [],
        ...action.payload.question,
      };
      return {
        ...state,
        schema: {
          ...state.schema,
          pages: state.schema.pages.map((p) =>
            p.id === action.payload.pageId
              ? { ...p, questions: [...p.questions, newQuestion] }
              : p,
          ),
        },
        selectedQuestionId: newQuestion.id,
      };
    }

    case "REMOVE_QUESTION": {
      return {
        ...state,
        schema: {
          ...state.schema,
          pages: state.schema.pages.map((p) =>
            p.id === action.payload.pageId
              ? {
                  ...p,
                  questions: p.questions.filter(
                    (q) => q.id !== action.payload.questionId,
                  ),
                }
              : p,
          ),
        },
        selectedQuestionId:
          state.selectedQuestionId === action.payload.questionId
            ? null
            : state.selectedQuestionId,
      };
    }

    case "UPDATE_QUESTION": {
      return {
        ...state,
        schema: {
          ...state.schema,
          pages: state.schema.pages.map((p) =>
            p.id === action.payload.pageId
              ? {
                  ...p,
                  questions: p.questions.map((q) =>
                    q.id === action.payload.questionId
                      ? { ...q, ...action.payload.updates }
                      : q,
                  ),
                }
              : p,
          ),
        },
      };
    }

    case "REORDER_QUESTIONS": {
      return {
        ...state,
        schema: {
          ...state.schema,
          pages: state.schema.pages.map((p) => {
            if (p.id !== action.payload.pageId) return p;
            const questions = [...p.questions];
            const [moved] = questions.splice(action.payload.fromIndex, 1);
            questions.splice(action.payload.toIndex, 0, moved);
            return { ...p, questions };
          }),
        },
      };
    }

    case "REORDER_PAGES": {
      const pages = [...state.schema.pages];
      const [moved] = pages.splice(action.payload.fromIndex, 1);
      pages.splice(action.payload.toIndex, 0, moved);
      return {
        ...state,
        schema: { ...state.schema, pages },
      };
    }

    case "MOVE_QUESTION": {
      let movedQuestion: Question | null = null;
      const pagesAfterRemove = state.schema.pages.map((p) => {
        if (p.id !== action.payload.fromPageId) return p;
        const questions = [...p.questions];
        [movedQuestion] = questions.splice(action.payload.fromIndex, 1);
        return { ...p, questions };
      });

      if (!movedQuestion) return state;

      const pagesAfterInsert = pagesAfterRemove.map((p) => {
        if (p.id !== action.payload.toPageId) return p;
        const questions = [...p.questions];
        questions.splice(action.payload.toIndex, 0, movedQuestion!);
        return { ...p, questions };
      });

      return {
        ...state,
        schema: { ...state.schema, pages: pagesAfterInsert },
      };
    }

    case "SELECT_QUESTION":
      return { ...state, selectedQuestionId: action.payload.questionId };

    case "SELECT_PAGE":
      return {
        ...state,
        selectedPageId: action.payload.pageId,
        selectedQuestionId: null,
      };

    case "SET_DRAGGING":
      return { ...state, isDragging: action.payload };

    default:
      return state;
  }
}
