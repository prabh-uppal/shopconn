import type { RouteObject } from 'react-router-dom';
import { OrderConfirmationPage } from '../../components/OrderConfirmationPage';
import OrdersPage from '../../components/OrdersPage';

export const orderRoutes: RouteObject[] = [
  { path: '/orders', element: <OrdersPage /> },
  { path: '/order-confirmation/:orderId', element: <OrderConfirmationPage /> },
];
