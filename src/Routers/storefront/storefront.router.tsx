import { useOutletContext, type RouteObject } from 'react-router-dom';
import Feed from '../../components/Feed';
import ProductDetail from '../../components/ProductDetail';
import SearchPage from '../../components/SearchPage';
import ShopsPage from '../../components/ShopsPage';
import type { GeneralLayoutOutletContext } from '../../layouts/general';

const FeedRoute = () => {
  const { isSearchOpen, searchQuery } = useOutletContext<GeneralLayoutOutletContext>();
  return <Feed searchQuery={searchQuery} isSearchOpen={isSearchOpen} />;
};

const SearchRoute = () => {
  const { searchQuery, setSearchQuery } = useOutletContext<GeneralLayoutOutletContext>();
  return <SearchPage searchQuery={searchQuery} setSearchQuery={setSearchQuery} />;
};

export const storefrontRoutes: RouteObject[] = [
  { path: '/', element: <FeedRoute /> },
  { path: '/shops', element: <ShopsPage /> },
  { path: '/search', element: <SearchRoute /> },
  { path: '/product/:productId', element: <ProductDetail /> },
];
