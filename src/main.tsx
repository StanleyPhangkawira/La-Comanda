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

// Auto-recover if a lazy chunk 404s right after a new GitHub Pages deployment
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    try {
      const last = Number(sessionStorage.getItem('lc_stale_reload_ts') || 0);
      if (Date.now() - last < 15000) return;
      sessionStorage.setItem('lc_stale_reload_ts', String(Date.now()));
    } catch {
      // Ignore storage access failures in private WebViews
    }
    const url = new URL(window.location.href);
    url.searchParams.set('_r', String(Date.now()));
    window.location.replace(url.toString());
  });
}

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
