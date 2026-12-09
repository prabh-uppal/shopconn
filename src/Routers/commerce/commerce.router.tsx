import { Navigate, type RouteObject } from 'react-router-dom';
import { CheckoutPage } from '../../components/CheckoutPage';
import UploadProduct from '../../components/UploadProduct';
import { useAuth } from '../../lib/AuthContext';

const CreateProductRoute = () => {
  const { user } = useAuth();
  return user ? <UploadProduct /> : <Navigate to="/profile" replace />;
};

export const commerceRoutes: RouteObject[] = [
  { path: '/checkout', element: <CheckoutPage /> },
  { path: '/create', element: <CreateProductRoute /> },
];
