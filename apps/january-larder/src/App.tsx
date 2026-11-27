import { Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { CompostPage } from './pages/CompostPage';
import { FreezerPage } from './pages/FreezerPage';
import { HomePage } from './pages/HomePage';
import { PantrySortPage } from './pages/PantrySortPage';
import { PlatePage } from './pages/PlatePage';
import { StocktakePage } from './pages/StocktakePage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/sort" element={<PantrySortPage />} />
      <Route path="/plate" element={<PlatePage />} />
      <Route path="/compost" element={<CompostPage />} />
      <Route path="/freezer" element={<FreezerPage />} />
      <Route path="/stocktake" element={<StocktakePage />} />
      <Route path="/about" element={<AboutPage />} />
    </Routes>
  );
}
