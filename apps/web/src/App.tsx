import { useEffect, useLayoutEffect, useState } from 'react';
import { PathScreen } from './screens/PathScreen';
import { LessonScreen } from './screens/LessonScreen';
import { AchievementsScreen } from './screens/AchievementsScreen';
import { AboutScreen } from './screens/AboutScreen';
import { WordsScreen } from './screens/WordsScreen';

/** Tiny hash router: #/ is the course path, #/lesson/<id>, #/practice and #/mistakes play. */
function useRoute() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const onChange = () => setHash(location.hash);
    addEventListener('hashchange', onChange);
    return () => removeEventListener('hashchange', onChange);
  }, []);
  return hash.replace(/^#\/?/, '').split('/');
}

export function navigate(path: string) {
  location.hash = `/${path}`;
}

export function App() {
  const [page, id] = useRoute();
  // Every screen opens from its top; the path then scrolls to the current lesson by itself.
  // Braces matter: newer browsers return a promise from scrollTo, and React would take it for a clean-up.
  useLayoutEffect(() => {
    scrollTo(0, 0);
  }, [page, id]);
  if (page === 'lesson' && id) return <LessonScreen key={id} mode={{ kind: 'lesson', lessonId: id }} />;
  if (page === 'practice') return <LessonScreen key="practice" mode={{ kind: 'practice' }} />;
  if (page === 'mistakes') return <LessonScreen key="mistakes" mode={{ kind: 'mistakes' }} />;
  if (page === 'achievements') return <AchievementsScreen />;
  if (page === 'about') return <AboutScreen />;
  if (page === 'words' && id) return <WordsScreen key={id} unitId={id} />;
  return <PathScreen />;
}
