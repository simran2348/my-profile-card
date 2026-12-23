import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { APP_TITLE } from '../shared/app';

export const Splash = () => {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen gap-2 bg-white dark:bg-gray-900">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
        {APP_TITLE}
      </h1>
      <p className="text-base text-gray-600 dark:text-gray-300">
        Coming soon
      </p>
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
