import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { RouterProvider } from 'react-router-dom';
import { queryClient } from './api';
import { frontendEnv } from './config/env';
import { AuthProvider } from './lib/AuthContext';
import { CartProvider } from './lib/CartContext';
import Router from './Routers/router';

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CartProvider>
          <RouterProvider router={Router()} />
        </CartProvider>
      </AuthProvider>
      {frontendEnv.isDev && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
