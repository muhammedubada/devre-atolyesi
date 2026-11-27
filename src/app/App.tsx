import { useEffect } from 'react';
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Shell } from './Shell';
import { HomeScreen } from './screens/HomeScreen';
import { RoadmapScreen } from './screens/RoadmapScreen';
import { LessonsScreen } from './screens/LessonsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { NotFound } from './screens/NotFound';
import { LessonScreen } from '@/lesson/LessonScreen';
import { LabScreen } from '@/lab/LabScreen';
import { TasksScreen, TaskScreen } from '@/tasks/TasksScreen';
import { RealworldScreen, ExperimentScreen } from '@/realworld/RealworldScreen';
import { PartsScreen } from '@/parts/PartsScreen';
import { ToolsScreen } from '@/tools/ToolsScreen';
import { JournalScreen } from '@/journal/JournalScreen';
import { useProgress } from '@/store/progress';
import { featureRoutes } from '@/features';

function ThemeSync() {
  const { theme, reducedMotion } = useProgress((s) => s.settings);
  useEffect(() => {
    const el = document.documentElement;
    if (theme === 'system') el.removeAttribute('data-theme');
    else el.setAttribute('data-theme', theme);
    el.setAttribute('data-reduced-motion', String(reducedMotion));
  }, [theme, reducedMotion]);
  return null;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export function App() {
  return (
    <HashRouter>
      <ThemeSync />
      <ScrollTop />
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<HomeScreen />} />
          <Route path="yol-haritasi" element={<RoadmapScreen />} />
          <Route path="dersler" element={<LessonsScreen />} />
          <Route path="ders/:lessonId" element={<LessonScreen />} />
          <Route path="lab" element={<LabScreen />} />
          <Route path="gorevler" element={<TasksScreen />} />
          <Route path="gorev/:taskId" element={<TaskScreen />} />
          <Route path="uygulamalar" element={<RealworldScreen />} />
          <Route path="uygulama/:experimentId" element={<ExperimentScreen />} />
          <Route path="parcalar" element={<PartsScreen />} />
          <Route path="araclar" element={<ToolsScreen />} />
          <Route path="gunluk" element={<JournalScreen />} />
          <Route path="ayarlar" element={<SettingsScreen />} />
          {featureRoutes.map((r) => <Route key={r.path} path={r.path} element={r.element} />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
