import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, getRoleHomePath } from '../context/AuthContext';
import { secureStorage } from '../utils/secureStorage';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  const token = secureStorage.getAuthToken();

  // If there is no token at all, instantly redirect to login
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If session is still actively verifying without user in state
  if (isLoading && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#0B1220]">
        <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // If not authenticated or no valid user profile, redirect to login
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const userRole = (user.role || 'user').toLowerCase().trim();

  if (allowedRoles && allowedRoles.length > 0) {
    const normalizedAllowed = allowedRoles.map((r) => r.toLowerCase().trim());
    if (!normalizedAllowed.includes(userRole)) {
      const destination = getRoleHomePath(userRole);
      // Avoid infinite redirect loop if already at destination
      if (location.pathname === destination || location.pathname.startsWith(`${destination}/`)) {
        return <>{children}</>;
      }
      return <Navigate to={destination} replace />;
    }
  }

  return <>{children}</>;
}

