import { HashRouter, Routes, Route } from 'react-router-dom';
import { StoreProvider } from './store.jsx';
import Layout from './components/Layout.jsx';
import ToastStack from './components/ToastStack.jsx';
import IntroPage from './pages/IntroPage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import Marketplace from './pages/Marketplace.jsx';
import Wallet from './pages/Wallet.jsx';
import MySessions from './pages/MySessions.jsx';
import MentorDesk from './pages/MentorDesk.jsx';
import DemoGuide from './pages/DemoGuide.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<IntroPage />} />
          <Route
            path="/home"
            element={
              <Layout>
                <LandingPage />
              </Layout>
            }
          />
          <Route
            path="/marketplace"
            element={
              <Layout>
                <Marketplace />
              </Layout>
            }
          />
          <Route
            path="/wallet"
            element={
              <Layout>
                <Wallet />
              </Layout>
            }
          />
          <Route
            path="/sessions"
            element={
              <Layout>
                <MySessions />
              </Layout>
            }
          />
          <Route
            path="/mentor"
            element={
              <Layout>
                <MentorDesk />
              </Layout>
            }
          />
          <Route
            path="/guide"
            element={
              <Layout>
                <DemoGuide />
              </Layout>
            }
          />
          <Route
            path="*"
            element={
              <Layout>
                <NotFound />
              </Layout>
            }
          />
        </Routes>
        <ToastStack />
      </HashRouter>
    </StoreProvider>
  );
}
