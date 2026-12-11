import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { FirebaseAuthProvider } from './firebase/FirebaseAuthContext.tsx';
import { FirebaseErrorBoundary } from './components/FirebaseErrorBoundary.tsx';
import { getActiveCourseId } from './courses/activeCourse';
import { ensureCourseLoaded } from './courses/courseRegistry';
import './index.css';

function mountApp() {
  createRoot(document.getElementById('root')!).render(
    <FirebaseErrorBoundary>
      <FirebaseAuthProvider>
        <App />
      </FirebaseAuthProvider>
    </FirebaseErrorBoundary>
  );
}

const initialCourse = getActiveCourseId();
if (initialCourse === 'es') {
  mountApp();
} else {
  ensureCourseLoaded(initialCourse).finally(mountApp);
}
