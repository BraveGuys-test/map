import {BrowserRouter, Route, Routes} from 'react-router-dom';
import {AppShell} from '@/layouts/AppShell';
import {BusinessesPage} from '@/pages/BusinessesPage';
import {DashboardPage} from '@/pages/DashboardPage';
import {DataSourcesPage} from '@/pages/DataSourcesPage';
import {ExplorePage} from '@/pages/ExplorePage';
import {MarketAnalysisPage} from '@/pages/MarketAnalysisPage';
import {NotFoundPage} from '@/pages/NotFoundPage';
import {ReportsPage} from '@/pages/ReportsPage';
import {SettingsPage} from '@/pages/SettingsPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/businesses" element={<BusinessesPage />} />
          <Route path="/market-analysis" element={<MarketAnalysisPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/data-sources" element={<DataSourcesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
