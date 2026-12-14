import { HashRouter, Routes, Route } from 'react-router-dom';
import { StoreProvider } from './store.jsx';
import Layout from './components/Layout.jsx';
import LandingPage from './pages/LandingPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route
              path="/marketplace"
              element={
                <PlaceholderPage
                  title="Marketplace"
                  description="Browse skill offers by category, level, and open time slots."
                />
              }
            />
            <Route
              path="/wallet"
              element={
                <PlaceholderPage
                  title="Wallet"
                  description="Inspect your derived credit balance and full transaction ledger."
                />
              }
            />
            <Route
              path="/sessions"
              element={
                <PlaceholderPage
                  title="My Sessions"
                  description="Manage upcoming bookings, cancellations, and post-session ratings."
                />
              }
            />
            <Route
              path="/mentor"
              element={
                <PlaceholderPage
                  title="Mentor Desk"
                  description="Publish new skill offers and mark completed teaching sessions."
                />
              }
            />
          </Routes>
        </Layout>
      </HashRouter>
    </StoreProvider>
  );
}
