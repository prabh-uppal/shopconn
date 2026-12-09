import type { RouteObject } from 'react-router-dom';
import Profile from '../../components/Profile';
import SellerProfile from '../../components/SellerProfile';
import { NotificationsPage } from '../../components/NotificationsPage';

export const profileRoutes: RouteObject[] = [
  { path: '/profile', element: <Profile /> },
  { path: '/seller/:sellerId', element: <SellerProfile /> },
  { path: '/notifications', element: <NotificationsPage /> },
];
