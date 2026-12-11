import { useState } from 'react';
import {
  BookOpen,
  Check,
  Cloud,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Sheet } from '@/components/ui/Sheet';
import { PressButton } from '@/components/ui/PressButton';
import { isFirebaseConfigured, signInWithGoogle, signOutUser } from '@/services/firebase';
import { createCourseShareUrl } from '@/services/share';
import { useAppStore } from '@/stores/useAppStore';

export function CourseSwitcher() {
  const { t } = useTranslation();
  const open = useAppStore((s) => s.courseSwitcherOpen);
  const setOpen = useAppStore((s) => s.setCourseSwitcherOpen);
  const courses = useAppStore((s) => s.courses);
  const modules = useAppStore((s) => s.modules);
  const lessons = useAppStore((s) => s.lessons);
  const activeCourseId = useAppStore((s) => s.activeCourseId);
  const setActiveCourse = useAppStore((s) => s.setActiveCourse);
  const createCourse = useAppStore((s) => s.createCourse);
  const renameCourse = useAppStore((s) => s.renameCourse);
  const deleteCourse = useAppStore((s) => s.deleteCourse);
  const loadDemoCourse = useAppStore((s) => s.loadDemoCourse);
  const setRoute = useAppStore((s) => s.setRoute);
  const user = useAppStore((s) => s.user);
  const pushToast = useAppStore((s) => s.pushToast);

  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCode, setEditCode] = useState('');
  const [editName, setEditName] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() && !name.trim()) return;
    await createCourse(code, name);
    setCode('');
    setName('');
    setCreating(false);
  };

  const startEditing = (courseId: string, curCode: string, curName: string) => {
    setEditingId(courseId);
    setEditCode(curCode);
    setEditName(curName);
  };

  const handleSaveRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    await renameCourse(editingId, editCode, editName);
    setEditingId(null);
  };

  const handleShareCourse = async (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    if (!course) return;

    const courseModules = modules.filter((m) => m.courseId === courseId);
    const modIds = new Set(courseModules.map((m) => m.id));
    const courseLessons = lessons.filter((l) => modIds.has(l.moduleId));

    try {
      const url = await createCourseShareUrl({
        course,
        modules: courseModules,
        lessons: courseLessons,
      });
      await navigator.clipboard.writeText(url);
      pushToast(t('courseSwitcher.shareCopied'), 'success');
    } catch {
      pushToast(t('courseSwitcher.shareFailed'), 'danger');
    }
  };

  const handleUploadNav = () => {
    setOpen(false);
    setRoute('upload');
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch {
      pushToast(t('courseSwitcher.firebaseNotConfigured'), 'danger');
    }
  };

  return (
    <Sheet open={open} onClose={() => setOpen(false)} title={t('courseSwitcher.title')}>
      <div className="space-y-4">
        {/* Course list */}
        {courses.length > 0 && (
          <div className="space-y-2">
            {courses.map((course) => {
              const isSelected = course.id === activeCourseId;
              const isEditing = editingId === course.id;
              const modCount = modules.filter((m) => m.courseId === course.id).length;

              if (isEditing) {
                return (
                  <form
                    key={course.id}
                    onSubmit={(e) => void handleSaveRename(e)}
                    className="p-3 rounded-xl bg-surface border-2 border-primary space-y-2"
                  >
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={editCode}
                        onChange={(e) => setEditCode(e.target.value)}
                        placeholder={t('courseSwitcher.courseCode')}
                        className="col-span-1 min-h-10 px-2.5 rounded-lg bg-bg border-2 border-border text-xs font-extrabold text-text outline-none focus:border-primary"
                        dir="auto"
                      />
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder={t('courseSwitcher.courseName')}
                        className="col-span-2 min-h-10 px-2.5 rounded-lg bg-bg border-2 border-border text-sm font-bold text-text outline-none focus:border-primary"
                        dir="auto"
                        autoFocus
                        required
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label={t('app.dismiss')}
                        className="min-w-10 min-h-10 px-3 rounded-lg bg-bg border border-border text-xs font-bold text-muted hover:text-text inline-flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                        <span>{t('app.dismiss')}</span>
                      </button>
                      <button
                        type="submit"
                        className="min-w-10 min-h-10 px-3 rounded-lg bg-primary text-white text-xs font-extrabold inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                        <span>{t('courseSwitcher.saveName')}</span>
                      </button>
                    </div>
                  </form>
                );
              }

              return (
                <div
                  key={course.id}
                  className={[
                    'flex items-center gap-1.5 p-2.5 rounded-xl border-2 transition-colors',
                    isSelected
                      ? 'option-selected'
                      : 'bg-bg border-border hover:bg-surface',
                  ].join(' ')}
                >
                  <button
                    type="button"
                    onClick={() => void setActiveCourse(course.id)}
                    className="flex-1 flex items-center gap-2.5 text-start min-h-12 min-w-0 outline-none"
                  >
                    <BookOpen className="w-5 h-5 shrink-0" strokeWidth={2.5} />
                    <div className="min-w-0">
                      <div className="font-extrabold text-sm truncate" dir="auto">
                        {course.code} — {course.name}
                      </div>
                      <div className="text-xs text-muted font-medium">
                        {t('courseSwitcher.modulesCount', { count: modCount })}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => startEditing(course.id, course.code, course.name)}
                    aria-label={t('courseSwitcher.renameCourse')}
                    title={t('courseSwitcher.renameCourse')}
                    className="min-w-10 min-h-10 shrink-0 inline-flex items-center justify-center rounded-lg text-muted hover:text-primary hover:bg-primary/10"
                  >
                    <Pencil className="w-4 h-4" strokeWidth={2.5} />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleShareCourse(course.id)}
                    aria-label={t('courseSwitcher.shareCourse')}
                    title={t('courseSwitcher.shareCourse')}
                    className="min-w-10 min-h-10 shrink-0 inline-flex items-center justify-center rounded-lg text-muted hover:text-primary hover:bg-primary/10"
                  >
                    <Share2 className="w-4 h-4" strokeWidth={2.5} />
                  </button>

                  <button
                    type="button"
                    onClick={() => void deleteCourse(course.id)}
                    aria-label={t('courseSwitcher.deleteCourse')}
                    title={t('courseSwitcher.deleteCourse')}
                    className="min-w-10 min-h-10 shrink-0 inline-flex items-center justify-center rounded-lg text-muted hover:text-danger hover:bg-danger/10"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={2.5} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Create new course inline form */}
        {creating ? (
          <form
            onSubmit={(e) => void handleCreate(e)}
            className="p-3 rounded-xl bg-surface border-2 border-border space-y-2.5"
          >
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t('courseSwitcher.courseCode')}
              className="w-full min-h-12 px-3 rounded-lg bg-bg border-2 border-border text-sm font-bold text-text outline-none focus:border-primary"
              dir="auto"
              required
            />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('courseSwitcher.courseName')}
              className="w-full min-h-12 px-3 rounded-lg bg-bg border-2 border-border text-sm font-medium text-text outline-none focus:border-primary"
              dir="auto"
              required
            />
            <div className="flex gap-2">
              <PressButton type="submit" variant="primary" fullWidth>
                {t('courseSwitcher.create')}
              </PressButton>
              <PressButton variant="surface" onClick={() => setCreating(false)}>
                {t('app.dismiss')}
              </PressButton>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 gap-2.5">
            <PressButton variant="primary" fullWidth onClick={handleUploadNav}>
              <Upload className="w-5 h-5" strokeWidth={2.5} />
              {t('courseSwitcher.uploadSlides')}
            </PressButton>

            <PressButton variant="surface" fullWidth onClick={() => setCreating(true)}>
              <Plus className="w-5 h-5" strokeWidth={2.5} />
              {t('courseSwitcher.newCourse')}
            </PressButton>
          </div>
        )}

        {/* Demo decks */}
        <div className="pt-3 border-t border-border space-y-2">
          <button
            type="button"
            onClick={() => void loadDemoCourse('en')}
            className="w-full min-h-12 px-3 rounded-xl bg-surface hover:bg-border/40 border border-border flex items-center gap-2.5 text-sm font-bold text-text text-start"
          >
            <Sparkles className="w-4 h-4 text-primary shrink-0" strokeWidth={2.5} />
            <span>{t('courseSwitcher.loadSampleEn')}</span>
          </button>
          <button
            type="button"
            onClick={() => void loadDemoCourse('ar')}
            className="w-full min-h-12 px-3 rounded-xl bg-surface hover:bg-border/40 border border-border flex items-center gap-2.5 text-sm font-bold text-text text-start"
          >
            <Sparkles className="w-4 h-4 text-primary shrink-0" strokeWidth={2.5} />
            <span dir="rtl">{t('courseSwitcher.loadSampleAr')}</span>
          </button>
        </div>

        {/* Cloud sync / Auth section */}
        <div className="pt-3 border-t border-border space-y-2.5">
          <div className="flex items-start gap-2 text-xs text-muted leading-relaxed">
            <Cloud className="w-4 h-4 shrink-0 mt-0.5 text-primary" strokeWidth={2.5} />
            <p>{t('courseSwitcher.cloudSyncNote')}</p>
          </div>

          {isFirebaseConfigured ? (
            user ? (
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface border border-border">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-text truncate">
                    {user.displayName ?? user.email}
                  </div>
                  <div className="text-[11px] text-muted truncate">{user.email}</div>
                </div>
                <PressButton variant="surface" onClick={() => void signOutUser()}>
                  <LogOut className="w-4 h-4" strokeWidth={2.5} />
                  {t('courseSwitcher.signOut')}
                </PressButton>
              </div>
            ) : (
              <PressButton variant="surface" fullWidth onClick={() => void handleSignIn()}>
                <LogIn className="w-4 h-4" strokeWidth={2.5} />
                {t('courseSwitcher.signInGoogle')}
              </PressButton>
            )
          ) : (
            <p className="text-xs font-medium text-muted bg-surface p-2.5 rounded-lg border border-border">
              {t('courseSwitcher.firebaseNotConfigured')}
            </p>
          )}
        </div>
      </div>
    </Sheet>
  );
}
