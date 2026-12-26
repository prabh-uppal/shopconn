import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { MotionConfig } from 'framer-motion';
import { Provider as JotaiProvider } from 'jotai';
import { RouterProvider } from 'react-router-dom';
import { queryClient } from './api';
import { frontendEnv } from './config/env';
import { AuthProvider } from './lib/AuthContext';
import { CartProvider } from './lib/CartContext';
import Router from './Routers/router';
import { appStore } from './store';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <JotaiProvider store={appStore}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <CartProvider>
              <RouterProvider router={Router()} />
            </CartProvider>
          </AuthProvider>
          {frontendEnv.isDev && <ReactQueryDevtools initialIsOpen={false} />}
        </QueryClientProvider>
      </JotaiProvider>
    </MotionConfig>
  );
}
