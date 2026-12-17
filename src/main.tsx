import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { FirebaseAuthProvider } from './firebase/FirebaseAuthContext.tsx';
import { FirebaseErrorBoundary } from './components/FirebaseErrorBoundary.tsx';
import { getActiveCourseId } from './courses/activeCourse';
import { ensureCourseLoaded } from './courses/courseRegistry';
import { getDevicePerfProfile } from './utils/devicePerfTier';
import './index.css';

// Initialize performance tier & .perf-low-power CSS class immediately so Menu/Map screens benefit too
getDevicePerfProfile();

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
