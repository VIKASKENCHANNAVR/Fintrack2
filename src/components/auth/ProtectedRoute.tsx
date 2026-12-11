import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { FinTrackMark } from '../shared/FinTrackMark';
import { useAuth } from '../../hooks/useAuth';

export const ProtectedRoute: React.FC = () => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F6F0E5] text-[#173B35] dark:bg-[#0D1D1A] dark:text-[#EAE4D7]">
        <FinTrackMark className="h-10 w-10 animate-pulse" />
        <p className="font-display text-base font-semibold">Verifying FinTrack session...</p>
        <p className="text-xs text-[#6B675E] dark:text-[#B3ACA0]">
          Connecting securely to your database workspace
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};
