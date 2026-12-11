import { useCallback, useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { useNavigate } from "~/lib/i18n/navigation";
import { BuilderFooter } from "../builder-footer";
import { BuilderRail } from "../builder-rail";
import { BasicStep } from "../steps/basic-step";
import { CertificateStep } from "../steps/certificate-step";
import { CurriculumStep } from "../steps/curriculum-step";
import { PreviewStep } from "../steps/preview-step";
import { QuizStep } from "../steps/quiz-step";
import { QuizQuestionModal } from "../quiz-question-modal";
import { AddLessonModal } from "../add-lesson-modal";
import {
  AddSectionModal,
  ConfirmRemoveSectionModal,
  EditSectionModal,
} from "../section-modals";
import { isCompleteQuestion, useQuizDraft } from "../../lib/use-quiz-draft";
import { FIELD_STEP, type BuilderField } from "../../lib/save-field-errors";
import {
  STEP_DEFINITIONS,
  nextStep,
  previousStep,
  visibleSteps,
} from "../../lib/builder-steps";
import {
  emptyDraft,
  type BuilderStep,
  type CategoryOption,
  type CourseDraft,
  emptyLessonDraft,
  lessonDraftDuration,
  lessonDraftOf,
  lessonTypeOf,
  type CertificateKind,
  type QuizQuestion,
  type LessonDraft,
} from "../../types";
import type { CourseSection } from "~/features/education/types";
import { formatDuration } from "~/features/education/lib/lesson-media";
import {
  CERTIFICATE_API_VALUE,
  DIFFICULTY_API_VALUE,
  lessonApiType,
  type BuilderSection,
} from "~/features/course-builder/types";

type SaveResult =
  | {
      ok: true;
      intent: "save-draft" | "submit";
      course: { id: string };
    }
  | {
      ok: false;
      error: string;
      fieldErrors: Record<string, string[]>;
      /** The message only points at `fieldErrors`; fixing them answers it. */
      fieldsOnly?: boolean;
      courseId?: string;
    }
  | { ok: true; intent: "presign-cover" };

interface CourseBuilderPageProps {
  categories: CategoryOption[];
  initialDraft?: CourseDraft;
  initialSections?: BuilderSection[];
  courseStatus?: "DRAFT" | "PENDING" | "PUBLISHED" | "UNPUBLISHED";
  canReplaceCurriculum?: boolean;
  canReplaceQuiz?: boolean;
  initialCertificate?: CertificateKind;
  initialPassMark?: string;
  initialQuestions?: QuizQuestion[];
  initialCourseId?: string | null;
  initialStep?: BuilderStep;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isSavedId(id: string) {
  return UUID_PATTERN.test(id);
}

export default function CourseBuilderPage({
  categories,
  initialDraft,
  initialSections,
  courseStatus,
  canReplaceCurriculum = true,
  canReplaceQuiz = true,
  initialCertificate,
  initialPassMark,
  initialQuestions,
  initialCourseId = null,
  initialStep = "basic",
}: CourseBuilderPageProps) {
  const fetcher = useFetcher<SaveResult>();
  const navigate = useNavigate();

  const [step, setStep] = useState<BuilderStep>(initialStep);
  const [draft, setDraft] = useState<CourseDraft>(
    () => initialDraft ?? emptyDraft(),
  );
  const [courseId, setCourseId] = useState<string | null>(initialCourseId);
  const [localErrors, setLocalErrors] = useState<Record<string, string[]>>({});
  const [serverErrors, setServerErrors] = useState<Record<string, string[]>>(
    {},
  );
  /* The refusal from the last save, held apart from `fetcher.data` so a retry
     or a fix can take it down without waiting for the next answer. */
  const [formFailure, setFormFailure] = useState<{
    message: string;
    pointsAtFields: boolean;
  } | null>(null);

  const [sections, setSections] = useState<BuilderSection[]>(
    () => initialSections ?? [],
  );
  const [lessonUploading, setLessonUploading] = useState(false);
  const [openSections, setOpenSections] = useState<Set<string>>(
    () => new Set((initialSections ?? []).map((section) => section.id)),
  );
  const added = useRef(0);

  const clearCurriculumError = () =>
    setLocalErrors(({ curriculum: _dropped, ...rest }) => rest);

  const [lessonTarget, setLessonTarget] = useState<string | null>(null);
  const [editingLesson, setEditingLesson] = useState<{
    sectionId: string;
    lessonId: string;
  } | null>(null);
  const [lessonDraft, setLessonDraft] = useState<LessonDraft>(emptyLessonDraft);

  const quiz = useQuizDraft({
    passMark: initialPassMark,
    questions: initialQuestions,
  });
  const [certificate, setCertificate] = useState<CertificateKind>(
    initialCertificate ?? "completion",
  );

  const toggleSection = (id: string) =>
    setOpenSections((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const [addingSection, setAddingSection] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [discardingSection, setDiscardingSection] = useState(false);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editSectionTitle, setEditSectionTitle] = useState("");
  const [removingSectionId, setRemovingSectionId] = useState<string | null>(
    null,
  );

  const openAddSection = () => {
    setNewSectionTitle("");
    setDiscardingSection(false);
    setAddingSection(true);
  };

  const closeAddSection = () => {
    setAddingSection(false);
    setDiscardingSection(false);
  };

  const confirmAddSection = () => {
    const title = newSectionTitle.trim();
    if (!title) return;
    added.current += 1;
    const id = `new-section-${added.current}`;
    setSections((current) => [...current, { id, title, lessons: [] }]);
    setOpenSections((current) => new Set(current).add(id));
    clearCurriculumError();
    closeAddSection();
  };

  const openEditSection = (sectionId: string) => {
    const section = sections.find((item) => item.id === sectionId);
    if (!section) return;
    setEditSectionTitle(section.title);
    setEditingSectionId(sectionId);
  };

  const saveSectionTitle = () => {
    const title = editSectionTitle.trim();
    if (title && editingSectionId) {
      setSections((current) =>
        current.map((section) =>
          section.id === editingSectionId ? { ...section, title } : section,
        ),
      );
    }
    setEditingSectionId(null);
  };

  const removeSection = () => {
    if (removingSectionId) {
      setSections((current) =>
        current.filter((section) => section.id !== removingSectionId),
      );
    }
    setRemovingSectionId(null);
  };

  const removingSection = sections.find(
    (section) => section.id === removingSectionId,
  );

  const moveSection = (draggedId: string, targetId: string) => {
    if (draggedId === targetId) return;
    setSections((current) => {
      const from = current.findIndex((section) => section.id === draggedId);
      const to = current.findIndex((section) => section.id === targetId);
      if (from < 0 || to < 0) return current;
      const next = [...current];
      next.splice(to, 0, next.splice(from, 1)[0]);
      return next;
    });
  };

  const moveLesson = (
    fromSectionId: string,
    lessonId: string,
    toSectionId: string,
    targetLessonId: string | null,
  ) => {
    if (fromSectionId === toSectionId && lessonId === targetLessonId) return;

    setSections((current) => {
      const lesson = current
        .find((section) => section.id === fromSectionId)
        ?.lessons.find((item) => item.id === lessonId);
      if (!lesson) return current;

      if (fromSectionId === toSectionId) {
        return current.map((section) => {
          if (section.id !== fromSectionId) return section;
          const lessons = [...section.lessons];
          const from = lessons.findIndex((item) => item.id === lessonId);
          const to = targetLessonId
            ? lessons.findIndex((item) => item.id === targetLessonId)
            : lessons.length - 1;
          if (from < 0 || to < 0 || from === to) return section;
          lessons.splice(to, 0, lessons.splice(from, 1)[0]);
          return { ...section, lessons };
        });
      }

      return current.map((section) => {
        if (section.id === fromSectionId) {
          return {
            ...section,
            lessons: section.lessons.filter((item) => item.id !== lessonId),
          };
        }
        if (section.id === toSectionId) {
          const lessons = [...section.lessons];
          const at = targetLessonId
            ? lessons.findIndex((item) => item.id === targetLessonId)
            : -1;
          lessons.splice(at < 0 ? lessons.length : at, 0, lesson);
          return { ...section, lessons };
        }
        return section;
      });
    });

    if (fromSectionId !== toSectionId) {
      setOpenSections((current) => new Set(current).add(toSectionId));
    }
  };

  const openAddLesson = (sectionId: string) => {
    setLessonDraft(emptyLessonDraft());
    setLessonUploading(false);
    setEditingLesson(null);
    setLessonTarget(sectionId);
  };

  const openEditLesson = (sectionId: string, lessonId: string) => {
    const saved = sections
      .find((section) => section.id === sectionId)
      ?.lessons.find((item) => item.id === lessonId);
    if (!saved) return;

    setLessonDraft(lessonDraftOf(saved));
    setLessonUploading(false);
    setLessonTarget(null);
    setEditingLesson({ sectionId, lessonId });
  };

  const closeLessonModal = () => {
    setLessonTarget(null);
    setEditingLesson(null);
  };

  const saveEditedLesson = () => {
    if (!editingLesson) return;

    const seconds = lessonDraftDuration(lessonDraft);

    setSections((current) =>
      current.map((section) =>
        section.id === editingLesson.sectionId
          ? {
              ...section,
              lessons: section.lessons.map((item) =>
                item.id === editingLesson.lessonId
                  ? {
                      ...item,
                      title: lessonDraft.title.trim(),
                      type: lessonTypeOf(lessonDraft.source),
                      url:
                        lessonDraft.source === "video"
                          ? lessonDraft.url.trim()
                          : null,
                      assetKey:
                        lessonDraft.source === "video"
                          ? null
                          : lessonDraft.assetKey,
                      pageCount:
                        lessonDraft.source === "pdf"
                          ? lessonDraft.pageCount
                          : null,
                      durationSeconds: seconds,
                      duration: formatDuration(seconds),
                    }
                  : item,
              ),
            }
          : section,
      ),
    );

    clearCurriculumError();
    setEditingLesson(null);
  };

  const deleteEditedLesson = () => {
    if (!editingLesson) return;

    setSections((current) =>
      current.map((section) =>
        section.id === editingLesson.sectionId
          ? {
              ...section,
              lessons: section.lessons.filter(
                (item) => item.id !== editingLesson.lessonId,
              ),
            }
          : section,
      ),
    );

    setEditingLesson(null);
  };

  const confirmAddLesson = () => {
    if (!lessonTarget) return;
    added.current += 1;

    const seconds = lessonDraftDuration(lessonDraft);

    setSections((current) =>
      current.map((section) =>
        section.id === lessonTarget
          ? {
              ...section,
              lessons: [
                ...section.lessons,
                {
                  id: `${lessonTarget}-new-${added.current}`,
                  title: lessonDraft.title.trim(),
                  type: lessonTypeOf(lessonDraft.source),
                  duration: formatDuration(seconds),
                  isPreview: false,
                  isComplete: false,
                  url:
                    lessonDraft.source === "video"
                      ? lessonDraft.url.trim()
                      : null,
                  assetKey:
                    lessonDraft.source === "video"
                      ? null
                      : lessonDraft.assetKey,
                  pageCount:
                    lessonDraft.source === "pdf" ? lessonDraft.pageCount : null,
                  durationSeconds: seconds,
                },
              ],
            }
          : section,
      ),
    );

    clearCurriculumError();
    setLessonTarget(null);
  };

  const steps = visibleSteps(certificate);

  const current = steps.includes(step) ? step : steps[steps.length - 1];

  const definition = STEP_DEFINITIONS[current];
  const back = previousStep(current, steps);
  const forward = nextStep(current, steps);
  const busy = fetcher.state !== "idle";

  const lockedReason =
    courseStatus === "PENDING"
      ? "This course is under review, so it cannot be edited. Withdraw the submission from Course Listing to make changes."
      : courseStatus === "PUBLISHED"
        ? "This course is live, so it cannot be edited. Unpublish it from Course Listing to make changes."
        : null;
  const isLocked = Boolean(lockedReason);

  const result = fetcher.data;
  const fieldErrors: Record<string, string[] | undefined> = {
    ...serverErrors,
    ...localErrors,
  };
  const formError = formFailure?.message ?? null;

  const patch = useCallback((changes: Partial<CourseDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
    const clear = (current: Record<string, string[]>) => {
      const next = { ...current };
      for (const key of Object.keys(changes)) delete next[key];
      return next;
    };
    setLocalErrors(clear);
    setServerErrors(clear);
  }, []);

  useEffect(() => {
    if (fetcher.state !== "idle" || !result || result.ok) return;

    setServerErrors(result.fieldErrors);
    setFormFailure({
      message: result.error,
      pointsAtFields: result.fieldsOnly === true,
    });
    const first = (Object.keys(FIELD_STEP) as BuilderField[]).find(
      (field) => result.fieldErrors[field]?.length,
    );
    if (first) setStep(FIELD_STEP[first]);
  }, [fetcher.state, result]);

  const clearServerError = (field: BuilderField) =>
    setServerErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  useEffect(() => clearServerError("curriculum"), [sections]);
  useEffect(() => clearServerError("quiz"), [quiz.questions, quiz.passMark]);

  /* A refusal that only pointed at fields is answered once every one of those
     fields has been corrected. One carrying its own problem (an issue that
     could not be placed on a field) stays until the next save. */
  useEffect(() => {
    if (formFailure?.pointsAtFields && Object.keys(serverErrors).length === 0) {
      setFormFailure(null);
    }
  }, [formFailure, serverErrors]);

  const basicErrors = () => {
    const errors: Record<string, string[]> = {};
    if (!draft.title.trim()) errors.title = ["Add a course title."];
    if (!draft.description.trim()) {
      errors.description = ["Add a course description."];
    }
    if (!draft.categoryId) errors.categoryId = ["Pick a category."];
    if (!draft.difficulty) {
      errors.difficulty = ["Pick a level of difficulty."];
    }
    if (!draft.coverImageKey) {
      errors.coverImageKey = ["Add a cover image."];
    }
    return errors;
  };

  const emptySections = sections.filter(
    (section) =>
      !section.lessons.some((item) => Boolean(item.url ?? item.assetKey)),
  );

  const curriculumErrors = () => {
    const errors: Record<string, string[]> = {};

    if (sections.length === 0) {
      errors.curriculum = ["Add at least one section."];
      return errors;
    }

    if (emptySections.length > 0) {
      errors.curriculum = [
        emptySections.length === 1
          ? `Add at least one lesson to "${emptySections[0].title}".`
          : "Every section needs at least one lesson.",
      ];
    }

    return errors;
  };

  const quizErrors = () => {
    const errors: Record<string, string[]> = {};
    if (!steps.includes("quiz")) return errors;

    if (!quiz.questions.some(isCompleteQuestion)) {
      errors.quiz = [
        quiz.questions.length === 0
          ? "A certificate of completion needs at least one question."
          : "Finish a question: it needs text, two answers and one marked correct.",
      ];
    }

    return errors;
  };

  const stepIsValid = (target: BuilderStep) => {
    const errors =
      target === "basic"
        ? basicErrors()
        : target === "curriculum"
          ? curriculumErrors()
          : target === "quiz"
            ? quizErrors()
            : {};

    setLocalErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const save = (intent: "save-draft" | "submit") => {
    if (isLocked) return false;

    const blocking: Array<[BuilderStep, Record<string, string[]>]> = [
      ["basic", basicErrors()],
      ...(intent === "submit"
        ? ([
            ["curriculum", curriculumErrors()],
            ["quiz", quizErrors()],
          ] as Array<[BuilderStep, Record<string, string[]>]>)
        : []),
    ];
    const failed = blocking.find(([, errors]) => Object.keys(errors).length);
    if (failed) {
      setLocalErrors(failed[1]);
      setStep(failed[0]);
      return false;
    }

    setLocalErrors({});
    setServerErrors({});
    setFormFailure(null);

    const chapters = sections.map((section) => ({
      ...(isSavedId(section.id) ? { id: section.id } : {}),
      title: section.title.trim() || "Untitled section",
      lessons: section.lessons
        .filter((lesson) => lesson.url || lesson.assetKey)
        .map((lesson) => ({
          ...(isSavedId(lesson.id) ? { id: lesson.id } : {}),
          title: lesson.title.trim(),
          type: lessonApiType(lesson),
          url: lesson.url,
          assetKey: lesson.assetKey,
          pageCount: lesson.pageCount,
          durationSeconds: lesson.durationSeconds,
          isPreview: lesson.isPreview,
        })),
    }));

    /* Unfinished questions are left out, so remember where each sent one sits
       in the list the author sees; errors then name the same Q-number. */
    const sentQuestions = quiz.questions
      .map((question, index) => ({ question, number: index + 1 }))
      .filter(({ question }) => isCompleteQuestion(question));
    const questions = sentQuestions.map(({ question }) => ({
      question: question.text.trim(),
      options: question.answers
        .filter((answer) => answer.text.trim())
        .map((answer) => ({
          label: answer.text.trim(),
          isCorrect: answer.correct,
        })),
    }));

    const nothingToOverwrite = !courseId;
    const sendCurriculum = nothingToOverwrite || canReplaceCurriculum;
    const sendQuiz = nothingToOverwrite || canReplaceQuiz;

    fetcher.submit(
      {
        intent,
        title: draft.title,
        description: draft.description,
        categoryId: draft.categoryId,
        ...(draft.coverImageKey ? { coverImageKey: draft.coverImageKey } : {}),
        ...(courseId ? { courseId } : {}),
        ...(sendCurriculum
          ? {
              curriculum: JSON.stringify({ chapters }),
            }
          : {}),
        ...(sendQuiz
          ? {
              quiz: JSON.stringify({
                passMark: Number(quiz.passMark) || 70,
                questions,
              }),
              quizNumbers: JSON.stringify(
                sentQuestions.map(({ number }) => number),
              ),
            }
          : {}),
        meta: JSON.stringify({
          difficulty: draft.difficulty
            ? DIFFICULTY_API_VALUE[draft.difficulty]
            : null,
          skills: draft.skills,
          outcomes: draft.outcomes
            .map((outcome) => outcome.trim())
            .filter(Boolean),
          tags: draft.tags,
          certificateKind: steps.includes("certificate")
            ? CERTIFICATE_API_VALUE[certificate]
            : null,
        }),
      },
      { method: "post" },
    );

    return true;
  };

  const savedCourseId =
    result?.ok === false
      ? result.courseId
      : result?.ok && "course" in result
        ? result.course.id
        : undefined;

  if (savedCourseId && savedCourseId !== courseId) {
    setCourseId(savedCourseId);
  }

  const submitted =
    fetcher.state === "idle" &&
    result?.ok === true &&
    result.intent === "submit";
  useEffect(() => {
    if (submitted) navigate("/course-listing?tab=in-review");
  }, [submitted, navigate]);

  const formErrorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (formError) {
      formErrorRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [formError]);

  return (
    <div className="flex min-h-screen bg-white">
      <BuilderRail
        steps={steps}
        current={current}
        title={initialCourseId ? "Edit Course" : "Create New Course"}
        onStepSelect={setStep}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-6 pt-9 pb-10">
          <div className="mx-auto max-w-275">
            <h2 className="mb-1.5 text-[26px] font-extrabold text-[#1A1A2E]">
              {definition.heading}
            </h2>
            <p className="mb-7 text-sm text-[#9A9AB0]">
              {definition.subheading}
            </p>

            {formError && (
              <p
                ref={formErrorRef}
                role="alert"
                className="mb-5 rounded-lg border border-[#FB3748]/30 bg-[#FB3748]/5 px-4 py-3 text-[13px] font-semibold text-[#FB3748]"
              >
                {formError}
              </p>
            )}

            {lockedReason && (
              <p className="mb-5 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-3 text-[13px] font-semibold text-[#B45309]">
                {lockedReason}
              </p>
            )}

            {courseId && (!canReplaceCurriculum || !canReplaceQuiz) && (
              <p className="mb-5 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/5 px-4 py-3 text-[13px] font-semibold text-[#B45309]">
                {`This course's saved ${
                  !canReplaceCurriculum && !canReplaceQuiz
                    ? "curriculum and quiz"
                    : !canReplaceCurriculum
                      ? "curriculum"
                      : "quiz"
                } could not be loaded, so what you see here is empty. Saving will leave the saved version untouched — reload before editing it.`}
              </p>
            )}

            {current === "basic" ? (
              <BasicStep
                draft={draft}
                categories={categories}
                fieldErrors={fieldErrors}
                onChange={patch}
              />
            ) : current === "curriculum" ? (
              <CurriculumStep
                error={fieldErrors.curriculum?.join("\n")}
                emptySectionIds={
                  new Set(
                    fieldErrors.curriculum
                      ? emptySections.map((section) => section.id)
                      : [],
                  )
                }
                sections={sections}
                openSections={openSections}
                onToggleSection={toggleSection}
                onAddSection={openAddSection}
                onEditSection={openEditSection}
                onMoveSection={moveSection}
                onMoveLesson={moveLesson}
                onAddLesson={openAddLesson}
                onEditLesson={isLocked ? undefined : openEditLesson}
              />
            ) : current === "quiz" ? (
              <QuizStep
                quiz={quiz}
                error={
                  localErrors.quiz
                    ? quizErrors().quiz?.[0]
                    : serverErrors.quiz?.join("\n")
                }
              />
            ) : current === "certificate" ? (
              <CertificateStep value={certificate} onChange={setCertificate} />
            ) : (
              <PreviewStep
                draft={draft}
                categories={categories}
                sections={sections}
                questionCount={quiz.questions.length}
                passMark={quiz.passMark}
                hasQuizStep={steps.includes("quiz")}
                onEditStep={setStep}
              />
            )}
          </div>
        </div>

        <BuilderFooter
          backLabel={back ? "Back" : null}
          continueLabel={forward ? "Continue" : null}
          showSubmit={current === "preview"}
          busy={busy || isLocked}
          onBack={() => back && setStep(back)}
          onContinue={() => {
            if (!forward || !stepIsValid(current)) return;
            setStep(forward);
          }}
          onSaveDraft={() => save("save-draft")}
          onSubmit={() => save("submit")}
        />
      </div>

      <QuizQuestionModal quiz={quiz} />

      {addingSection && (
        <AddSectionModal
          title={newSectionTitle}
          onTitleChange={setNewSectionTitle}
          onConfirm={confirmAddSection}
          onClose={closeAddSection}
          discarding={discardingSection}
          onRequestDiscard={() =>
            newSectionTitle.trim()
              ? setDiscardingSection(true)
              : closeAddSection()
          }
          onCancelDiscard={() => setDiscardingSection(false)}
        />
      )}

      {editingSectionId && (
        <EditSectionModal
          title={editSectionTitle}
          onTitleChange={setEditSectionTitle}
          onSave={saveSectionTitle}
          onDelete={() => {
            setRemovingSectionId(editingSectionId);
            setEditingSectionId(null);
          }}
          onClose={() => setEditingSectionId(null)}
        />
      )}

      {removingSection && (
        <ConfirmRemoveSectionModal
          lessonCount={removingSection.lessons.length}
          onConfirm={removeSection}
          onClose={() => setRemovingSectionId(null)}
        />
      )}

      {(lessonTarget || editingLesson) && (
        <AddLessonModal
          draft={lessonDraft}
          mode={editingLesson ? "edit" : "add"}
          onChange={(changes) =>
            setLessonDraft((current) => ({ ...current, ...changes }))
          }
          onConfirm={editingLesson ? saveEditedLesson : confirmAddLesson}
          onDelete={editingLesson ? deleteEditedLesson : undefined}
          onClose={closeLessonModal}
          uploading={lessonUploading}
          onUploadingChange={setLessonUploading}
        />
      )}
    </div>
  );
}
