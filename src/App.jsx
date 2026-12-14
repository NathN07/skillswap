import { HashRouter, Routes, Route } from 'react-router-dom';
import { StoreProvider } from './store.jsx';
import Layout from './components/Layout.jsx';
import LandingPage from './pages/LandingPage.jsx';
import Marketplace from './pages/Marketplace.jsx';
import Wallet from './pages/Wallet.jsx';
import MySessions from './pages/MySessions.jsx';
import MentorDesk from './pages/MentorDesk.jsx';

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/wallet" element={<Wallet />} />
            <Route path="/sessions" element={<MySessions />} />
            <Route path="/mentor" element={<MentorDesk />} />
          </Routes>
        </Layout>
      </HashRouter>
    </StoreProvider>
  );
}
