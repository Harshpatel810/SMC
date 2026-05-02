import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user, activeSocietyId } = useAuth();
  const [stats, setStats] = useState({});

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [bills, payments, notices, complaints] = await Promise.all([
          api.get('/bills', { params: activeSocietyId ? { societyId: activeSocietyId } : undefined }),
          api.get('/payments', { params: activeSocietyId ? { societyId: activeSocietyId } : undefined }),
          api.get('/notices', { params: activeSocietyId ? { societyId: activeSocietyId } : undefined }),
          api.get('/complaints', { params: activeSocietyId ? { societyId: activeSocietyId } : undefined }),
        ]);

        setStats({
          bills: bills.data.length,
          pendingPayments: payments.data.filter((item) => item.status === 'pending').length,
          notices: notices.data.length,
          openComplaints: complaints.data.filter((item) => item.status !== 'resolved').length,
        });
      } catch {
        setStats({ bills: 0, pendingPayments: 0, notices: 0, openComplaints: 0 });
      }
    };

    fetchStats();
  }, [activeSocietyId]);

  const membershipApproved =
    user?.role !== 'user' || (user?.memberships || []).some((item) => item.status === 'approved');
  const managerHasWings =
    user?.role !== 'manager' ||
    (user?.managerWingAssignments || []).some((assignment) => Array.isArray(assignment.wings) && assignment.wings.length > 0);

  return (
    <section className="stack-lg">
      <div className="page-head">
        <div>
          <p className="eyebrow">Overview</p>
          <h2>Welcome, {user?.fullName}</h2>
          <p className="muted">Track maintenance, payments, notices, and complaints from one workspace.</p>
        </div>
        {user?.role === 'user' && !membershipApproved ? (
          <p className="warning-chip">Your society membership is pending. Submit an invite code request and wait for manager approval.</p>
        ) : null}
        {user?.role === 'manager' && !managerHasWings ? (
          <p className="warning-chip">No wings assigned yet. Open Manage Wings and select at least one wing.</p>
        ) : null}
      </div>

      <section className="kpi-strip">
        <article className="kpi-item">
          <p className="kpi-label">Total Bills</p>
          <p className="kpi-value">{stats.bills || 0}</p>
          <p className="kpi-note">All visible bills</p>
        </article>
        <article className="kpi-item">
          <p className="kpi-label">Pending Payments</p>
          <p className="kpi-value">{stats.pendingPayments || 0}</p>
          <p className="kpi-note">Needs manager review</p>
        </article>
        <article className="kpi-item">
          <p className="kpi-label">Notices</p>
          <p className="kpi-value">{stats.notices || 0}</p>
          <p className="kpi-note">Latest society updates</p>
        </article>
        <article className="kpi-item">
          <p className="kpi-label">Open Complaints</p>
          <p className="kpi-value">{stats.openComplaints || 0}</p>
          <p className="kpi-note">Track unresolved issues</p>
        </article>
      </section>

      <section className="panel">
        <h3>How To Use</h3>
        <div className="steps-grid">
          <p><strong>1.</strong> Complete society membership and wait for approval.</p>
          <p><strong>2.</strong> Submit payment requests for active maintenance bills.</p>
          <p><strong>3.</strong> Follow notices and complaints for daily updates.</p>
        </div>
      </section>
    </section>
  );
}
