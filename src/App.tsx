import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { SessionTimeoutProvider } from './context/SessionTimeoutContext';
import { Preloader } from './components/common/Preloader';
import { RouteSeo } from './components/common/RouteSeo';
import { OfflineNotice } from './components/common/OfflineNotice';
import { InstallPrompt } from './components/common/InstallPrompt';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MotionConfig } from 'framer-motion';
import { TooltipProvider } from './components/ui/tooltip';

// Public Layout & Pages
import { PublicLayout } from './layouts/PublicLayout';
import { Home } from './pages/public/Home';
import { About } from './pages/public/About';
import { Services } from './pages/public/Services';
import { Terms } from './pages/public/Terms';
import { Privacy } from './pages/public/Privacy';
import { Delete } from './pages/public/Delete';
import { NotFound } from './pages/public/NotFound';
import { AppHome } from './pages/mobile/AppHome';
import { BoostDropdownDemo } from './pages/public/BoostDropdownDemo';

// Auth Pages
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { VerifyCode } from './pages/auth/VerifyCode';
import { ForgotPassword } from './pages/auth/ForgotPassword';
import { ResetPassword } from './pages/auth/ResetPassword';

// User Dashboard Layout & Pages
import { DashboardLayout } from './layouts/DashboardLayout';
import { Overview } from './pages/dashboard/Overview';
import { Deposit } from './pages/dashboard/Deposit';
import { BoostAccount } from './pages/dashboard/BoostAccount';
import { BuyAccount } from './pages/dashboard/BuyAccount';
import { StoreAccounts } from './pages/dashboard/StoreAccounts';
import { AdminStoreAccounts } from './pages/admin/AdminStoreAccounts';
import { BuyNumber } from './pages/dashboard/BuyNumber';
import { AdminNumbers } from './pages/admin/AdminNumbers';
import { PayBills } from './pages/dashboard/PayBills';
import { AdminGlobalgle } from './pages/admin/AdminGlobalgle';
import { Gifts } from './pages/dashboard/GiftsFlights';
import { EsimStore } from './pages/dashboard/ProductStore';
import { GuestOrder } from './pages/public/GuestOrder';
import { AdminGuestOrders } from './pages/admin/AdminGuestOrders';
import { FlightBooking } from './pages/dashboard/FlightBooking';

const ShopEsimRedirect: React.FC = () => {
  const { id } = useParams();
  return <Navigate to={`/services/esim/${id ?? ''}`} replace />;
};
import { AdminGiftsFlights } from './pages/admin/AdminGiftsFlights';
import { Verification } from './pages/dashboard/Verification';
import { AdminVerification } from './pages/admin/AdminVerification';
import { VoiceNotes } from './pages/dashboard/VoiceNotes';
import { AdminVoiceNotes } from './pages/admin/AdminVoiceNotes';
import { Orders } from './pages/dashboard/Orders';
import { Transactions } from './pages/dashboard/Transactions';
import { Profile } from './pages/dashboard/Profile';
import { Notifications } from './pages/dashboard/Notifications';
import { TransactionPin } from './pages/dashboard/TransactionPin';
import { ChangePassword } from './pages/dashboard/ChangePassword';
import { Biometrics } from './pages/dashboard/Biometrics';
import { Menu } from './pages/dashboard/Menu';
import { Support } from './pages/dashboard/Support';
import { Analytics } from './pages/dashboard/Analytics';
import { Referral } from './pages/dashboard/Referral';
import { SupportTickets } from './pages/admin/SupportTickets';
import { ManualDeposits } from './pages/admin/ManualDeposits';

// Admin Layout & Pages
import { AdminLayout } from './layouts/AdminLayout';
import { AdminOverview } from './pages/admin/AdminOverview';
import { UsersList } from './pages/admin/UsersList';
import { Admins } from './pages/admin/Admins';
import { EditUser } from './pages/admin/EditUser';
import { UsersOrders } from './pages/admin/UsersOrders';
import { BillPayments } from './pages/admin/BillPayments';
import { BillsProvider } from './pages/admin/BillsProvider';
import { DepositsList } from './pages/admin/DepositsList';
import { Settings } from './pages/admin/Settings';
import { BankTransfers } from './pages/admin/BankTransfers';
import { Broadcast } from './pages/admin/Broadcast';
import { AdminNotifications } from './pages/admin/AdminNotifications';
import { VirtualAccountsList } from './pages/admin/VirtualAccountsList';
import { CodedFone } from './pages/admin/CodedFone';
import { BuyAccounts } from './pages/admin/BuyAccounts';
import { AdminAnalytics } from './pages/admin/AdminAnalytics';



// Session Timeout Wrapper providing unified inactivity and max lifetime enforcement
const AppSessionTimeoutWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user, logout } = useAuth();
  return (
    <SessionTimeoutProvider
      isAuthenticated={isAuthenticated}
      userRole={user?.role}
      onLogout={logout}
    >
      {children}
    </SessionTimeoutProvider>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={300}>
      <ThemeProvider>
        <AuthProvider>
          <AppSessionTimeoutWrapper>
            <Preloader />
            <RouteSeo />
            <OfflineNotice />
            <InstallPrompt />
            <Routes>
            {/* Public Website Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              {/* Developer API removed from the site */}
              <Route path="/api-docs" element={<Navigate to="/" replace />} />
              <Route path="/services" element={<Services />} />
              <Route path="/services/:kind" element={<Services />} />
              {/* eSIM product page (guest checkout); signed-in users are sent to the dashboard */}
              <Route path="/services/:kind/:id" element={<Services />} />
              {/* old guest-checkout links */}
              <Route path="/shop/esim" element={<Navigate to="/services/esim" replace />} />
              <Route path="/shop/esim/:id" element={<ShopEsimRedirect />} />
              <Route path="/shop/flights" element={<Navigate to="/services/flights" replace />} />
              <Route path="/guest/order/:ref" element={<GuestOrder />} />
              <Route path="/explore" element={<Navigate to="/" replace />} />
              <Route path="/explores" element={<Navigate to="/" replace />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/delete" element={<Delete />} />
              <Route path="/delete-account" element={<Delete />} />
            </Route>

            {/* UI check: Boost "Choose Service" dropdown at mobile + desktop widths (sample data, no login) */}
            <Route path="/demo/boost-dropdown" element={<BoostDropdownDemo />} />

            {/* Mobile App Home / Welcome Screen */}
            <Route path="/app" element={<AppHome />} />
            <Route path="/welcome" element={<AppHome />} />
            <Route path="/mobile" element={<AppHome />} />

            {/* Authentication Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify" element={<VerifyCode />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* User / Vendor / Driver Dashboard */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['user', 'vendor', 'driver', 'manager', 'assistant']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Overview />} />
              <Route path="deposit" element={<Deposit />} />
              <Route path="boost" element={<BoostAccount />} />
              <Route path="buy-account" element={<BuyAccount />} />
              <Route path="store-accounts" element={<StoreAccounts />} />
              <Route path="buy-number" element={<BuyNumber />} />
              <Route path="pay-bills" element={<PayBills />} />
              {/* eSIM: products listed by the admin (Admin → Gifts, Flights & eSIM → eSIM), delivered by email on approval */}
              <Route path="esim" element={<EsimStore />} />
              <Route path="esim/:id" element={<EsimStore />} />
              <Route path="gifts" element={<Gifts />} />
              {/* Flight Tickets: name, date of birth, type of flight, from, to, gender, date, amount → pay; ticket PDF emailed on approval */}
              <Route path="flights" element={<FlightBooking />} />
              <Route path="verification" element={<Verification />} />
              <Route path="voice-notes" element={<VoiceNotes />} />
              <Route path="orders" element={<Orders />} />
              <Route path="transactions" element={<Transactions />} />
              <Route path="profile" element={<Profile />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="transaction-pin" element={<TransactionPin />} />
              <Route path="change-password" element={<ChangePassword />} />
              <Route path="biometrics" element={<Biometrics />} />
              <Route path="menu" element={<Menu />} />
              <Route path="support" element={<Support />} />
              <Route path="api" element={<Navigate to="/dashboard" replace />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="referral" element={<Referral />} />
              <Route path="delete" element={<Delete />} />
              <Route path="delete-account" element={<Delete />} />
            </Route>

            {/* Admin Suite Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminOverview />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="users" element={<UsersList />} />
              <Route path="admins" element={<Admins />} />
              <Route path="edit-user" element={<EditUser />} />
              <Route path="edit-user/:code" element={<EditUser />} />
              <Route path="orders" element={<UsersOrders />} />
              <Route path="bills" element={<BillPayments />} />
              <Route path="support" element={<SupportTickets />} />
              <Route path="manual-deposits" element={<ManualDeposits />} />
              <Route path="bank-transfers" element={<BankTransfers />} />
              <Route path="deposits" element={<DepositsList />} />
              <Route path="virtual-accounts" element={<VirtualAccountsList />} />
              <Route path="codedfone" element={<CodedFone />} />
              <Route path="buy-accounts" element={<BuyAccounts />} />
              <Route path="numbers" element={<AdminNumbers />} />
              <Route path="globalgle" element={<AdminGlobalgle />} />
              <Route path="guest-orders" element={<AdminGuestOrders />} />
              <Route path="store-accounts" element={<AdminStoreAccounts />} />
              <Route path="gifts-flights" element={<Navigate to="/admin/gifts-flights/gifts" replace />} />
              <Route path="gifts-flights/:tab" element={<AdminGiftsFlights />} />
              <Route path="verification" element={<AdminVerification />} />
              <Route path="voice-notes" element={<AdminVoiceNotes />} />
              <Route path="service-provider" element={<Navigate to="/admin/service-provider/bills" replace />} />
              <Route path="service-provider/bills" element={<BillsProvider />} />
              <Route path="service-provider/smm" element={<Navigate to="/admin/codedfone" replace />} />
              <Route path="settings/bills" element={<Navigate to="/admin/service-provider/bills" replace />} />
              <Route path="settings" element={<Navigate to="/admin/settings/site" replace />} />
              <Route path="settings/:section" element={<Settings />} />
              <Route path="broadcast" element={<Broadcast />} />
              <Route path="notifications" element={<AdminNotifications />} />
            </Route>

            {/* Old staff areas (removed) → home for their role */}
            <Route path="/manager/*" element={<Navigate to="/dashboard" replace />} />
            <Route path="/assistant/*" element={<Navigate to="/dashboard" replace />} />

            {/* Services Alias */}

            {/* 404 Page Not Found */}
            <Route path="/404" element={<NotFound />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </AppSessionTimeoutWrapper>
        </AuthProvider>
      </ThemeProvider>
      </TooltipProvider>
      </MotionConfig>
    </BrowserRouter>
  );
};

export default App;

