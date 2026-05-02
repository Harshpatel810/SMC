import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSocietyId, setActiveSocietyId] = useState(localStorage.getItem('sms_active_society') || '');

  const userProfiles = useMemo(() => {
    if (!user || user.role !== 'user') {
      return [];
    }

    return (user.memberships || [])
      .filter((membership) => membership.status === 'approved' && membership.society)
      .map((membership) => ({
        societyId: membership.society._id || membership.society,
        societyName: membership.society.name || 'Society',
        societyCode: membership.society.inviteCode || '',
        wing: membership.wing,
      }));
  }, [user]);

  const login = async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    localStorage.setItem('sms_token', data.token);
    await refreshMe();
  };

  const signup = async (payload) => {
    const { data } = await api.post('/auth/signup', payload);
    if (data?.token) {
      localStorage.setItem('sms_token', data.token);
      await refreshMe();
    }
    return data;
  };

  const logout = () => {
    localStorage.removeItem('sms_token');
    localStorage.removeItem('sms_active_society');
    setUser(null);
    setActiveSocietyId('');
  };

  const refreshMe = async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
    } catch {
      localStorage.removeItem('sms_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('sms_token');
    if (!token) {
      setLoading(false);
      return;
    }
    refreshMe();
  }, []);

  useEffect(() => {
    if (!user || user.role !== 'user') {
      if (activeSocietyId) {
        setActiveSocietyId('');
        localStorage.removeItem('sms_active_society');
      }
      return;
    }

    const approvedSocietyIds = userProfiles.map((profile) => profile.societyId?.toString());
    const current = activeSocietyId ? String(activeSocietyId) : '';
    if (current && approvedSocietyIds.includes(current)) {
      return;
    }

    const next = approvedSocietyIds[0] || '';
    setActiveSocietyId(next);
    if (next) {
      localStorage.setItem('sms_active_society', next);
    } else {
      localStorage.removeItem('sms_active_society');
    }
  }, [user, userProfiles, activeSocietyId]);

  const switchActiveSociety = (societyId) => {
    const value = String(societyId || '');
    setActiveSocietyId(value);
    if (value) {
      localStorage.setItem('sms_active_society', value);
    } else {
      localStorage.removeItem('sms_active_society');
    }
  };

  const value = useMemo(
    () => ({ user, setUser, loading, login, signup, logout, refreshMe, activeSocietyId, switchActiveSociety, userProfiles }),
    [user, loading, activeSocietyId, userProfiles]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
