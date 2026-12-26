import GlobalLayout from '../layouts/general';
import { storefrontRoutes } from './storefront/storefront.router';
import { orderRoutes } from './orders/order.router';
import { profileRoutes } from './Profiles/userProfiler.router';
import { commerceRoutes } from './commerce/commerce.router';
import { createBrowserRouter, Link, RouteObject } from 'react-router-dom';

const NotFoundPage = () => (
  <div className="min-h-dvh bg-canvas text-ink flex flex-col items-center justify-center p-6 text-center">
    <p className="text-xs font-bold uppercase tracking-widest text-accent-text mb-2">404</p>
    <h1 className="text-2xl font-extrabold tracking-tight mb-2">Page not found</h1>
    <p className="text-sm text-ink-muted max-w-xs mb-6">
      The page you are looking for moved or no longer exists.
    </p>
    <Link
      to="/"
      className="px-5 py-2.5 rounded-full bg-cta hover:bg-cta-hover text-cta-fg text-sm font-semibold transition-colors"
    >
      Back to marketplace
    </Link>
  </div>
);

const Router = () => {
  const routes: RouteObject[] = [
    {
      element: <GlobalLayout />,
      children: [...orderRoutes, ...storefrontRoutes, ...profileRoutes, ...commerceRoutes],
    },
    {
      path: '*',
      element: <NotFoundPage />,
    },
  ];
  return createBrowserRouter(routes);
};

export default Router;
