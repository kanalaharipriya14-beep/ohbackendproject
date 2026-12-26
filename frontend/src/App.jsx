import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute, { PublicOnlyRoute, RootRedirect } from './routes/ProtectedRoute';
import LoadingSpinner from './components/common/LoadingSpinner';

// Authenticated showcase & discovery pages (preserved intact)
import Home from './pages/public/Home';
import ExploreOpportunities from './pages/public/ExploreOpportunities';
import OpportunityDetails from './pages/public/OpportunityDetails';
import About from './pages/public/About';
import Contact from './pages/public/Contact';

// Public authentication pages
import Login from './pages/auth/Login';
import RegisterChoice from './pages/auth/RegisterChoice';
import StudentRegister from './pages/auth/StudentRegister';
import OrganizerRegister from './pages/auth/OrganizerRegister';
import ForgotPassword from './pages/auth/ForgotPassword';

// Lazy-loaded role dashboards
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const StudentProfile = lazy(() => import('./pages/student/StudentProfile'));
const MyApplications = lazy(() => import('./pages/student/MyApplications'));
const SavedOpportunities = lazy(() => import('./pages/student/SavedOpportunities'));
const StudentNotifications = lazy(() => import('./pages/student/StudentNotifications'));
const SuggestOpportunity = lazy(() => import('./pages/student/SuggestOpportunity'));
const ExternalTracker = lazy(() => import('./pages/student/ExternalTracker'));

const OrganizerDashboard = lazy(() => import('./pages/organizer/OrganizerDashboard'));
const OrganizationProfile = lazy(() => import('./pages/organizer/OrganizationProfile'));
const OrganizerManageOpportunities = lazy(() => import('./pages/organizer/ManageOpportunities'));
const CreateOpportunity = lazy(() => import('./pages/organizer/CreateOpportunity'));
const EditOpportunity = lazy(() => import('./pages/organizer/EditOpportunity'));
const Applicants = lazy(() => import('./pages/organizer/Applicants'));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ManageUsers = lazy(() => import('./pages/admin/ManageUsers'));
const ManageOrganizers = lazy(() => import('./pages/admin/ManageOrganizers'));
const AdminManageOpportunities = lazy(() => import('./pages/admin/ManageOpportunities'));
const ManageApplications = lazy(() => import('./pages/admin/ManageApplications'));
const ManageCategories = lazy(() => import('./pages/admin/ManageCategories'));
const AdminAnalytics = lazy(() => import('./pages/admin/AdminAnalytics'));
const ImportCentre = lazy(() => import('./pages/admin/ImportCentre'));

const NotFoundPage = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-[#070812] px-4 text-center">
    <p className="font-display text-6xl font-extrabold text-[#8B5CF6]">404</p>
    <h1 className="mt-3 text-2xl font-bold text-[#F8FAFC]">Page Not Found</h1>
    <p className="mt-2 max-w-md text-sm text-[#94A3B8]">
      The page you are looking for doesn’t exist or may have been moved.
    </p>
    <Link to="/" className="btn-primary mt-6">
      Return to OpportunityHub
    </Link>
  </div>
);

const App = () => {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Toaster theme="dark" position="top-right" richColors closeButton />
          <Suspense fallback={<LoadingSpinner fullScreen label="Loading page..." />}>
            <Routes>
              {/* Authentication-first Root Redirect */}
              <Route path="/" element={<RootRedirect />} />

              {/* Public Guest-Only Authentication Routes */}
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <Login />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicOnlyRoute>
                    <RegisterChoice />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register/student"
                element={
                  <PublicOnlyRoute>
                    <StudentRegister />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register/organizer"
                element={
                  <PublicOnlyRoute>
                    <OrganizerRegister />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/forgot-password"
                element={
                  <PublicOnlyRoute>
                    <ForgotPassword />
                  </PublicOnlyRoute>
                }
              />

              {/* Authenticated Showcase & Discovery Routes */}
              <Route
                path="/home"
                element={
                  <ProtectedRoute allowedRoles={['student', 'organizer', 'admin']}>
                    <Home />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/explore"
                element={
                  <ProtectedRoute allowedRoles={['student', 'organizer', 'admin']}>
                    <ExploreOpportunities />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/opportunities/:id"
                element={
                  <ProtectedRoute allowedRoles={['student', 'organizer', 'admin']}>
                    <OpportunityDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/about"
                element={
                  <ProtectedRoute allowedRoles={['student', 'organizer', 'admin']}>
                    <About />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/contact"
                element={
                  <ProtectedRoute allowedRoles={['student', 'organizer', 'admin']}>
                    <Contact />
                  </ProtectedRoute>
                }
              />

              {/* Student Dashboard Routes */}
              <Route
                path="/student/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/profile"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/applications"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <MyApplications />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/saved"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <SavedOpportunities />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/notifications"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentNotifications />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/suggest"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <SuggestOpportunity />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/external-tracker"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <ExternalTracker />
                  </ProtectedRoute>
                }
              />

              {/* Organizer Dashboard Routes */}
              <Route
                path="/organizer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['organizer']}>
                    <OrganizerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/organizer/profile"
                element={
                  <ProtectedRoute allowedRoles={['organizer']}>
                    <OrganizationProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/organizer/opportunities"
                element={
                  <ProtectedRoute allowedRoles={['organizer']}>
                    <OrganizerManageOpportunities />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/organizer/opportunities/create"
                element={
                  <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                    <CreateOpportunity />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/organizer/opportunities/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                    <EditOpportunity />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/organizer/applicants"
                element={
                  <ProtectedRoute allowedRoles={['organizer']}>
                    <Applicants />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/organizer/notifications"
                element={
                  <ProtectedRoute allowedRoles={['organizer']}>
                    <StudentNotifications />
                  </ProtectedRoute>
                }
              />

              {/* Admin Dashboard Routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ManageUsers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/organizers"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ManageOrganizers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/opportunities"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminManageOpportunities />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/applications"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ManageApplications />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/categories"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ManageCategories />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminAnalytics />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/import-centre"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ImportCentre />
                  </ProtectedRoute>
                }
              />

              {/* 404 */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
};

export default App;
