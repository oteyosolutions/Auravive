import React, { Suspense, lazy, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { motion } from 'framer-motion';

// Layout
import Layout from './components/Layout/Layout';
import PublicLayout from './components/Layout/PublicLayout';
import PrivateRoute from './components/Auth/PrivateRoute';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './hooks/AuthProvider';

// Pages (loaded on demand, so the first visit downloads less)
const Home = lazy(() => import('./pages/Home/Home'));
const About = lazy(() => import('./pages/About/About'));
const Login = lazy(() => import('./pages/Auth/Login'));
const Register = lazy(() => import('./pages/Auth/Register'));
const ForgotPassword = lazy(() => import('./pages/Auth/ForgotPassword'));
const Profile = lazy(() => import('./pages/Profile/Profile'));
const Pricing = lazy(() => import('./pages/Pricing/Pricing'));
const Terms = lazy(() => import('./pages/Terms/Terms'));
const Privacy = lazy(() => import('./pages/Privacy/Privacy'));
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard'));
const AIChat = lazy(() => import('./pages/AIChat/AIChat'));
const Journey = lazy(() => import('./pages/Journey/Journey'));
const MoodTracking = lazy(() => import('./pages/MoodTracking/MoodTracking'));
const Mindfulness = lazy(() => import('./pages/Mindfulness/Mindfulness'));
const Resources = lazy(() => import('./pages/Resources/Resources'));
const Courses = lazy(() => import('./pages/Courses/Courses'));
const Community = lazy(() => import('./pages/Community/Community'));
const GetHelp = lazy(() => import('./pages/GetHelp/GetHelp'));
const NotFound = lazy(() => import('./pages/NotFound/NotFound'));

const PageLoader = () => (
  <div
    className="min-h-[50vh] flex items-center justify-center"
    role="status"
    aria-live="polite"
  >
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-500" />
    <span className="sr-only">Loading</span>
  </div>
);

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

const AppRoutes = () => {
  const location = useLocation();

  return (
    <ErrorBoundary resetKey={location.pathname}>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Routes - No Auth Required */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/about" element={<About />} />

            {/* Crisis help must be reachable without logging in */}
            <Route path="/help" element={<GetHelp />} />

            {/* These still show the home page until real pages exist */}
            <Route path="/services" element={<Home />} />
            <Route path="/faq" element={<Home />} />
            <Route path="/contact" element={<Home />} />
            <Route path="/donate" element={<Home />} />
            <Route path="/cookies" element={<Home />} />

            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Protected Routes - Auth Required */}
          <Route element={<PrivateRoute />}>
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/ai-companion" element={<AIChat />} />
              <Route path="/journey" element={<Journey />} />
              <Route path="/mood-tracking" element={<MoodTracking />} />
              <Route path="/mindfulness" element={<Mindfulness />} />
              <Route path="/resources" element={<Resources />} />
              <Route path="/courses" element={<Courses />} />
              <Route path="/community" element={<Community />} />
              <Route path="/get-help" element={<GetHelp />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <ScrollToTop />

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#1e293b',
              color: '#f8fafc',
              borderRadius: '12px',
              padding: '16px',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
            },
            success: {
              style: {
                border: '1px solid rgba(16, 185, 129, 0.3)',
              },
            },
            error: {
              style: {
                border: '1px solid rgba(239, 68, 68, 0.3)',
              },
            },
          }}
        />

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <AppRoutes />
        </motion.div>
      </AuthProvider>
    </Router>
  );
}

export default App;