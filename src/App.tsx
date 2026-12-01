/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AuthPortal } from './components/AuthPortal';
import { CitizenPortal } from './components/CitizenPortal';
import { InvestigatorDashboard } from './components/InvestigatorDashboard';
import { AuthUser } from './types';
import { apiRequest } from './utils/api';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [investigatorClaimRequired, setInvestigatorClaimRequired] = useState<boolean>(false);
  const [checkingSession, setCheckingSession] = useState<boolean>(true);

  useEffect(() => {
    void checkAuthStatus();
  }, []);

  async function checkAuthStatus() {
    setCheckingSession(true);
    try {
      const res = await apiRequest<{
        user: AuthUser | null;
        investigatorClaimRequired: boolean;
      }>('/api/auth/status');
      setUser(res.user);
      setInvestigatorClaimRequired(res.investigatorClaimRequired);
    } catch {
      setUser(null);
    } finally {
      setCheckingSession(false);
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // clear state regardless
    }
    setUser(null);
    await checkAuthStatus();
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm text-slate-600">Sessiya tekshirilmoqda...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPortal
        investigatorClaimRequired={investigatorClaimRequired}
        onAuthenticated={(loggedInUser) => {
          setUser(loggedInUser);
          setInvestigatorClaimRequired(false);
        }}
      />
    );
  }

  if (user.role === 'investigator') {
    return <InvestigatorDashboard user={user} onLogout={handleLogout} />;
  }

  return <CitizenPortal user={user} onLogout={handleLogout} />;
}
