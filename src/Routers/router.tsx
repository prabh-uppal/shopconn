import GlobalLayout from '../layouts/general';
import { storefrontRoutes } from './storefront/storefront.router';
import { orderRoutes } from './orders/order.router';
import { profileRoutes } from './Profiles/userProfiler.router';
import { commerceRoutes } from './commerce/commerce.router';
import { createBrowserRouter, RouteObject } from 'react-router-dom';

const Router = () => {
  const routes: RouteObject[] = [
    {
      element: <GlobalLayout />,
      children: [...orderRoutes, ...storefrontRoutes, ...profileRoutes, ...commerceRoutes],
    },
    {
      path: '*',
      element: <div> page not found</div>,
    },

    {
      path: '/login',
      element: <div>login</div>,
    },
    {
      path: '/register',
      element: <div>register</div>,
    },
  ];
  return createBrowserRouter(routes);
};

export default Router;
