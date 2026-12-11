import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { CourseBundle } from '@/types/curriculum';
import { BottomNav } from '@/components/hud/BottomNav';
import { CourseSwitcher } from '@/components/hud/CourseSwitcher';
import { SettingsSheet } from '@/components/hud/SettingsSheet';
import { TopHUD } from '@/components/hud/TopHUD';
import { PressButton } from '@/components/ui/PressButton';
import { Sheet } from '@/components/ui/Sheet';
import { ToastHost } from '@/components/ui/Toast';
import { DashboardMapPage } from '@/pages/DashboardMapPage';
import { ExamArenaPage } from '@/pages/ExamArenaPage';
import { LessonArenaPage } from '@/pages/LessonArenaPage';
import { SummaryPage } from '@/pages/SummaryPage';
import { UploadPage } from '@/pages/UploadPage';
import { subscribeAuthState } from '@/services/firebase';
import { clearShareParamsFromUrl, resolveIncomingSharedCourse } from '@/services/share';
import { useAppStore } from '@/stores/useAppStore';
import { PwaPrompt } from './PwaPrompt';

export function App() {
  const { t } = useTranslation();
  const hydrated = useAppStore((s) => s.hydrated);
  const route = useAppStore((s) => s.route);
  const hydrate = useAppStore((s) => s.hydrate);
  const setUser = useAppStore((s) => s.setUser);
  const importSharedCourse = useAppStore((s) => s.importSharedCourse);
  const pushToast = useAppStore((s) => s.pushToast);

  const [pendingShare, setPendingShare] = useState<CourseBundle | null>(null);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated) return;
    const unsubscribe = subscribeAuthState((user) => {
      void setUser(user);
    });
    return unsubscribe;
  }, [hydrated, setUser]);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;

    void resolveIncomingSharedCourse()
      .then((bundle) => {
        if (!cancelled && bundle) {
          setPendingShare(bundle);
        }
      })
      .catch(() => {
        if (!cancelled) {
          pushToast(t('share.invalidLink'), 'danger');
          clearShareParamsFromUrl();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hydrated, pushToast, t]);

  const handleConfirmImport = async () => {
    if (!pendingShare) return;
    const importedName = pendingShare.course.name;
    await importSharedCourse(pendingShare);
    setPendingShare(null);
    clearShareParamsFromUrl();
    pushToast(t('share.importedToast', { name: importedName }), 'success');
  };

  const handleDismissImport = () => {
    setPendingShare(null);
    clearShareParamsFromUrl();
  };

  const showChrome = route === 'map' || route === 'upload';

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] bg-bg text-text">
        {showChrome && <TopHUD />}

        {!hydrated ? (
          <div className="min-h-[60dvh] flex items-center justify-center">
            <div className="w-8 h-8 rounded-full border-4 border-border border-t-primary animate-spin" />
          </div>
        ) : (
          <>
            {route === 'map' && <DashboardMapPage />}
            {route === 'upload' && <UploadPage />}
            {route === 'lesson' && <LessonArenaPage />}
            {route === 'exam' && <ExamArenaPage />}
            {route === 'summary' && <SummaryPage />}
          </>
        )}

        {showChrome && <BottomNav />}

        <CourseSwitcher />
        <SettingsSheet />
        <ToastHost />
        <PwaPrompt />

        <Sheet
          open={Boolean(pendingShare)}
          onClose={handleDismissImport}
          title={
            pendingShare
              ? t('share.importTitle', { name: pendingShare.course.name })
              : ''
          }
        >
          {pendingShare && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-muted leading-relaxed">
                {t('share.importBody', {
                  modules: pendingShare.modules.length,
                  lessons: pendingShare.lessons.length,
                })}
              </p>
              <div className="space-y-2.5">
                <PressButton
                  variant="primary"
                  fullWidth
                  onClick={() => void handleConfirmImport()}
                >
                  {t('share.importAction')}
                </PressButton>
                <PressButton variant="surface" fullWidth onClick={handleDismissImport}>
                  {t('app.dismiss')}
                </PressButton>
              </div>
            </div>
          )}
        </Sheet>
      </div>
    </MotionConfig>
  );
}
