import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from './lib/AuthContext';
import { CartProvider } from './lib/CartContext';
import Router from './Routers/router';

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <RouterProvider router={Router()} />
      </CartProvider>
    </AuthProvider>
  );
}
