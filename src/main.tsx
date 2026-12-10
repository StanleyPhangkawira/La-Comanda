import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { FirebaseAuthProvider } from './firebase/FirebaseAuthContext.tsx';
import { FirebaseErrorBoundary } from './components/FirebaseErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <FirebaseErrorBoundary>
    <FirebaseAuthProvider>
      <App />
    </FirebaseAuthProvider>
  </FirebaseErrorBoundary>
);
