import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from './hooks/redux';
import { fetchMe } from './store/slices/authSlice';
import { fetchExchangeRates } from './store/slices/currencySlice';
import Spinner from './components/common/Spinner';

// Layouts
import LandingLayout from './layouts/LandingLayout';
import MainLayout from './layouts/MainLayout';
import AuthLayout from './layouts/AuthLayout';

// Pages
import LandingPage from './pages/Landing/LandingPage';
import LoginPage from './pages/Auth/LoginPage';
import RegisterPage from './pages/Auth/RegisterPage';
import ForgotPasswordPage from './pages/Auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/Auth/ResetPasswordPage';
import OAuthCallbackPage from './pages/Auth/OAuthCallbackPage';
import LenisProvider from './components/animations/LenisProvider';
import ExplorePage from './pages/Explore/ExplorePage';
import DestinationDetailPage from './pages/Destination/DestinationDetailPage';
import DashboardPage from './pages/Dashboard/DashboardPage';
import PlanTripPage from './pages/PlanTrip/PlanTripPage';
import MyTripsPage from './pages/MyTrips/MyTripsPage';
import TripDetailPage from './pages/TripDetail/TripDetailPage';
import ItineraryPage from './pages/Itinerary/ItineraryPage';
import MapPage from './pages/Map/MapPage';
import BudgetPage from './pages/Budget/BudgetPage';
import SavedPlacesPage from './pages/SavedPlaces/SavedPlacesPage';
import ProfilePage from './pages/Profile/ProfilePage';
import NotificationsPage from './pages/Notifications/NotificationsPage';
import SettingsPage from './pages/Settings/SettingsPage';
import SupportPage from './pages/Support/SupportPage';

const ExploreWorldPage = lazy(() => import('./pages/ExploreWorld/ExploreWorldPage'));

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAppSelector(state => state.auth);
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAppSelector(state => state.auth);
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <>{children}</>;
}

export default function App() {
  const dispatch = useAppDispatch();
  const { token } = useAppSelector(state => state.auth);

  useEffect(() => {
    dispatch(fetchExchangeRates());
  }, [dispatch]);

  useEffect(() => {
    if (token) dispatch(fetchMe());
  }, [dispatch, token]);

  return (
    <LenisProvider>
      <BrowserRouter>
        <Routes>
          {/* Landing */}
          <Route element={<LandingLayout />}>
            <Route path="/" element={<LandingPage />} />
          </Route>

          {/* Auth */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
            <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
          </Route>

        {/* Public pages with main nav */}
        <Route element={<MainLayout />}>
          <Route path="/explore" element={<ExplorePage />} />
          <Route
            path="/explore-world"
            element={
              <Suspense
                fallback={
                  <div className="min-h-screen bg-[#060E1F] flex items-center justify-center">
                    <Spinner size="lg" />
                  </div>
                }
              >
                <ExploreWorldPage />
              </Suspense>
            }
          />
          <Route path="/destination/:id" element={<DestinationDetailPage />} />
          <Route path="/support" element={<SupportPage />} />

          {/* Protected pages */}
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/plan-trip" element={<ProtectedRoute><PlanTripPage /></ProtectedRoute>} />
          <Route path="/my-trips" element={<ProtectedRoute><MyTripsPage /></ProtectedRoute>} />
          <Route path="/trips/:id" element={<ProtectedRoute><TripDetailPage /></ProtectedRoute>} />
          <Route path="/trips/:id/itinerary" element={<ProtectedRoute><ItineraryPage /></ProtectedRoute>} />
          <Route path="/map" element={<ProtectedRoute><MapPage /></ProtectedRoute>} />
          <Route path="/budget" element={<ProtectedRoute><BudgetPage /></ProtectedRoute>} />
          <Route path="/saved-places" element={<ProtectedRoute><SavedPlacesPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </LenisProvider>
  );
}
