import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { SecurityDashboard } from './SecurityDashboard';
import { SecuritySupabaseProvider } from './SecuritySupabaseProvider';

export const HotelSecurityModule: React.FC = () => (
  <SecuritySupabaseProvider>
    <Routes>
      <Route path="dashboard" element={<SecurityDashboard />} />
      <Route path="sign-in" element={<Navigate to="/login" replace />} />
      <Route path="sign-up" element={<Navigate to="/register" replace />} />
      <Route path="" element={<Navigate to="dashboard" replace />} />
      <Route path="*" element={<Navigate to="dashboard" replace />} />
    </Routes>
  </SecuritySupabaseProvider>
);
