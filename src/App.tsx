import { HashRouter, Route, Routes } from 'react-router-dom';
import { ProgressProvider } from './progress-context';
import { SpeechProvider } from './speech-context';
import { Shell } from './components/Shell';
import { HomePage } from './pages/HomePage';
import { LessonPage } from './pages/LessonPage';
import { QuizPage } from './pages/QuizPage';
import { ReviewPage } from './pages/ReviewPage';
import { VocabPage } from './pages/VocabPage';

export function App() {
  return (
    <ProgressProvider>
      <SpeechProvider>
      <HashRouter>
        <Shell>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/lesson/:chapterId/:sectionId" element={<LessonPage />} />
            <Route path="/quiz/:chapterId" element={<QuizPage />} />
            <Route path="/review" element={<ReviewPage />} />
            <Route path="/vocab" element={<VocabPage />} />
          </Routes>
        </Shell>
      </HashRouter>
      </SpeechProvider>
    </ProgressProvider>
  );
}
