import { useEffect } from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';
import { CheckoutPage } from '../../components/CheckoutPage';
import UploadProduct from '../../components/UploadProduct';
import { useAuth } from '../../lib/AuthContext';

const CreateProductRoute = () => {
  const { isAuthenticated, openAuthModal } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      openAuthModal('Sign in or register to create posts and list products.', 'signup');
    }
  }, [isAuthenticated, openAuthModal]);

  return isAuthenticated ? <UploadProduct /> : <Navigate to="/profile" replace />;
};

export const commerceRoutes: RouteObject[] = [
  { path: '/checkout', element: <CheckoutPage /> },
  { path: '/create', element: <CreateProductRoute /> },
];
