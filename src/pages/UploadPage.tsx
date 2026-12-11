import { useRef, useState } from 'react';
import { Check, FileUp, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { parseSlideFile, SlideParseError } from '@/core/parsing';
import { buildModuleCurriculum, type BuiltModuleResult } from '@/core/generation/curriculumBuilder';
import { runSlidePipeline } from '@/services/slidePipeline';
import { PressButton } from '@/components/ui/PressButton';
import { useAppStore } from '@/stores/useAppStore';

export function UploadPage() {
  const { t } = useTranslation();
  const courses = useAppStore((s) => s.courses);
  const modules = useAppStore((s) => s.modules);
  const activeCourseId = useAppStore((s) => s.activeCourseId);
  const createCourse = useAppStore((s) => s.createCourse);
  const addModuleToCourse = useAppStore((s) => s.addModuleToCourse);
  const setRoute = useAppStore((s) => s.setRoute);
  const pushToast = useAppStore((s) => s.pushToast);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    activeCourseId ?? (courses.length === 0 ? '__new__' : ''),
  );
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newCourseName, setNewCourseName] = useState('');
  const [moduleTitle, setModuleTitle] = useState('');
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewModules, setPreviewModules] = useState<BuiltModuleResult[] | null>(null);
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());

  const processFile = async (file: File) => {
    setParsing(true);
    setProgress(5);
    setPreviewModules(null);
    setRemovedIds(new Set());

    try {
      const rawSlides = await parseSlideFile(file, (pct) => setProgress(pct));

      const isCreatingNew =
        selectedCourseId === '__new__' || (!selectedCourseId && !activeCourseId);
      let targetCourseId = isCreatingNew ? '' : selectedCourseId || activeCourseId || '';
      if (!targetCourseId) {
        const defaultName =
          newCourseName.trim() || file.name.replace(/\.(pdf|pptx)$/i, '').replace(/[_-]+/g, ' ');
        const defaultCode = newCourseCode.trim().toUpperCase() || 'COURSE';
        const created = await createCourse(defaultCode, defaultName);
        targetCourseId = created.id;
        setSelectedCourseId(created.id);
      }

      const existingCount = modules.filter((m) => m.courseId === targetCourseId).length;
      const baseTitle =
        moduleTitle.trim() ||
        rawSlides.find((s) => s.title)?.title ||
        file.name.replace(/\.(pdf|pptx)$/i, '');

      setModuleTitle(baseTitle);

      // Run 4-stage cleaning & automatic multi-module splitting pipeline
      const splitChunks = runSlidePipeline(rawSlides, baseTitle);

      const builtList: BuiltModuleResult[] = [];
      for (let i = 0; i < splitChunks.length; i += 1) {
        const chunk = splitChunks[i];
        if (!chunk) continue;
        const built = buildModuleCurriculum({
          courseId: targetCourseId,
          title: chunk.title,
          fileName: file.name,
          slides: chunk.slides,
          order: existingCount + i + 1,
          existingModuleCount: existingCount + i,
        });
        const count = built.lessons.reduce((sum, l) => sum + l.questions.length, 0);
        if (count > 0) {
          builtList.push(built);
        }
      }

      if (builtList.length === 0) {
        pushToast(t('upload.noQuestions'), 'danger');
      } else {
        setPreviewModules(builtList);
      }
    } catch (err: unknown) {
      if (err instanceof SlideParseError) {
        pushToast(t(`upload.errors.${err.code}`), 'danger');
      } else {
        pushToast(t('upload.errors.CORRUPT_FILE'), 'danger');
      }
    } finally {
      setParsing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const toggleRemoveQuestion = (qId: string) => {
    setRemovedIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  const handleSave = async () => {
    if (!previewModules) return;
    let savedAny = false;

    for (let idx = 0; idx < previewModules.length; idx += 1) {
      const item = previewModules[idx];
      if (!item) continue;

      const filteredLessons = item.lessons
        .map((l) => ({
          ...l,
          questions: l.questions.filter((q) => !removedIds.has(q.id)),
        }))
        .filter((l) => l.questions.length > 0);

      if (filteredLessons.length === 0) continue;

      const updatedMod = {
        ...item.module,
        title:
          previewModules.length === 1 && moduleTitle.trim()
            ? moduleTitle.trim()
            : item.module.title,
        lessonIds: filteredLessons.map((l) => l.id),
      };

      await addModuleToCourse(updatedMod.courseId, updatedMod, filteredLessons);
      savedAny = true;
    }

    if (!savedAny) {
      pushToast(t('upload.noQuestions'), 'danger');
      return;
    }

    pushToast(t('upload.savedToast'), 'success');
    setRoute('map');
  };

  const previewQuestions = previewModules
    ? previewModules
        .flatMap((m) => m.lessons)
        .flatMap((l) => l.questions)
        .filter((q) => !removedIds.has(q.id))
    : [];

  return (
    <main className="max-w-md mx-auto pt-6 pb-28 px-4 space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl md:text-2xl font-extrabold text-text">{t('upload.title')}</h1>
        <p className="text-sm font-medium text-muted">{t('upload.subtitle')}</p>
      </div>

      {/* Course & Module Metadata */}
      <div className="page-card rounded-lg p-4 space-y-3">
        <label className="block space-y-1">
          <span className="text-xs font-extrabold text-muted">{t('upload.courseLabel')}</span>
          <select
            value={selectedCourseId || activeCourseId || '__new__'}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full min-h-12 px-3 rounded-lg bg-surface border-2 border-border text-sm font-bold text-text outline-none focus:border-primary"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
            <option value="__new__">{t('upload.newCourseOption')}</option>
          </select>
        </label>

        {(selectedCourseId === '__new__' || courses.length === 0) && (
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={newCourseCode}
              onChange={(e) => setNewCourseCode(e.target.value)}
              placeholder={t('upload.newCourseCodeLabel')}
              dir="auto"
              className="col-span-1 min-h-12 px-3 rounded-lg bg-surface border-2 border-border text-xs font-extrabold text-text outline-none focus:border-primary"
            />
            <input
              type="text"
              value={newCourseName}
              onChange={(e) => setNewCourseName(e.target.value)}
              placeholder={t('upload.newCourseNameLabel')}
              dir="auto"
              className="col-span-2 min-h-12 px-3 rounded-lg bg-surface border-2 border-border text-sm font-bold text-text outline-none focus:border-primary"
            />
          </div>
        )}

        <label className="block space-y-1">
          <span className="text-xs font-extrabold text-muted">{t('upload.moduleTitleLabel')}</span>
          <input
            type="text"
            value={moduleTitle}
            onChange={(e) => setModuleTitle(e.target.value)}
            placeholder={t('upload.moduleTitlePlaceholder')}
            dir="auto"
            className="w-full min-h-12 px-3 rounded-lg bg-surface border-2 border-border text-sm font-bold text-text outline-none focus:border-primary"
          />
        </label>
      </div>

      {/* Drop Zone or Progress */}
      {!previewModules && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={[
            'page-card rounded-lg p-6 text-center space-y-4 border-dashed transition-colors',
            dragging ? 'border-primary bg-primary/5' : '',
          ].join(' ')}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            onChange={handleFileChange}
            className="sr-only"
          />

          {parsing ? (
            <div className="py-4 space-y-3">
              <Loader2 className="w-9 h-9 mx-auto text-primary animate-spin" strokeWidth={2.5} />
              <p className="text-sm font-extrabold text-text">
                {t('upload.parsing', { progress })}
              </p>
              <div className="h-2.5 w-full rounded-full bg-surface overflow-hidden border border-border">
                <div
                  className="h-full bg-primary transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <>
              <UploadCloud className="w-10 h-10 mx-auto text-primary" strokeWidth={2.5} />
              <div className="space-y-1">
                <p className="text-base font-extrabold text-text">{t('upload.dropTitle')}</p>
                <p className="text-xs font-medium text-muted">{t('upload.dropHint')}</p>
              </div>
              <PressButton
                variant="primary"
                fullWidth
                onClick={() => fileInputRef.current?.click()}
              >
                <FileUp className="w-5 h-5" strokeWidth={2.5} />
                <span>{t('upload.browse')}</span>
              </PressButton>
            </>
          )}
        </div>
      )}

      {/* Preview of generated modules & questions with delete */}
      {previewModules && (
        <div className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-text">
              {t('upload.previewTitle', { count: previewQuestions.length })}
            </h2>
            {previewModules.length > 1 && (
              <p className="text-xs font-extrabold text-primary dark:text-[#A9A2FF]">
                {t('upload.splitModulesCount', { count: previewModules.length })}
              </p>
            )}
            <p className="text-xs font-medium text-muted">{t('upload.previewSubtitle')}</p>
          </div>

          <div className="space-y-2 max-h-[44dvh] overflow-y-auto pe-1">
            {previewQuestions.map((q) => (
              <div
                key={q.id}
                className="p-3 rounded-lg bg-surface border border-border flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-[11px] font-extrabold text-primary dark:text-[#A9A2FF]">
                    <span>{t(`lesson.types.${q.type}`)}</span>
                    <span className="text-muted">•</span>
                    <span className="text-muted">
                      {t('lesson.slideRef', { num: q.sourceSlide })}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-text leading-snug" dir="auto">
                    {q.prompt}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleRemoveQuestion(q.id)}
                  aria-label={t('upload.deleteQuestion')}
                  className="min-w-10 min-h-10 shrink-0 inline-flex items-center justify-center rounded-lg text-muted hover:text-danger hover:bg-danger/10"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={2.5} />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <PressButton variant="success" fullWidth onClick={() => void handleSave()}>
              <Check className="w-5 h-5" strokeWidth={2.5} />
              <span>{t('upload.saveModule')}</span>
            </PressButton>

            <PressButton
              variant="surface"
              fullWidth
              onClick={() => {
                setPreviewModules(null);
                setRemovedIds(new Set());
              }}
            >
              {t('upload.tryAnother')}
            </PressButton>
          </div>
        </div>
      )}
    </main>
  );
}
