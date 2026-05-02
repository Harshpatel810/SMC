import { useEffect, useState } from 'react';
import api from '../../api/client';

const initial = {
  name: '',
  address: '',
};

export default function AdminSocietiesPage() {
  const [form, setForm] = useState(initial);
  const [societies, setSocieties] = useState([]);
  const [pendingManagers, setPendingManagers] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviewBusyId, setReviewBusyId] = useState('');

  const load = async () => {
    const [socRes, pendingRes] = await Promise.all([
      api.get('/societies'),
      api.get('/societies/manager-signup-requests'),
    ]);
    setSocieties(socRes.data);
    setPendingManagers(pendingRes.data);
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const { data } = await api.post('/societies', {
        name: form.name.trim(),
        address: form.address.trim(),
      });
      setMessage(
        `Society created. Society Code: ${data?.credentials?.inviteCode || data?.society?.inviteCode}, Manager ID: ${data?.credentials?.managerSignupId || data?.society?.managerSignupId}`
      );
      setForm(initial);
      await load();
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to create society.');
    } finally {
      setBusy(false);
    }
  };

  const reviewManager = async (managerUserId, status) => {
    setReviewBusyId(managerUserId);
    try {
      await api.patch(`/societies/manager-signup-requests/${managerUserId}/review`, { status });
      await load();
    } finally {
      setReviewBusyId('');
    }
  };

  return (
    <section className="stack-lg">
      <h2>Society Administration</h2>
      <p className="muted">Create society codes and approve manager signup requests.</p>

      <form className="form-grid" onSubmit={submit}>
        <input
          required
          placeholder="Society Name"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
        />
        <input
          placeholder="Address"
          value={form.address}
          onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
        />
        {message ? <p className="success-chip">{message}</p> : null}
        {error ? <p className="error-text">{error}</p> : null}
        <button className="btn full" type="submit" disabled={busy}>
          {busy ? 'Creating...' : 'Create Society'}
        </button>
      </form>

      <section className="panel stack-md">
        <h3>Pending Manager Approvals</h3>
        {pendingManagers.length === 0 ? (
          <p className="muted">No pending manager signup requests.</p>
        ) : (
          <div className="list-grid">
            {pendingManagers.map((manager) => (
              <article className="item-card" key={manager._id}>
                <h3>{manager.fullName}</h3>
                <p>{manager.email}</p>
                <p>Phone: {manager.phone || 'N/A'}</p>
                <p>Society: {manager.managerRequestedSociety?.name || 'N/A'}</p>
                <p>
                  Society Code: <strong>{manager.managerRequestedSociety?.inviteCode || 'N/A'}</strong>
                </p>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn"
                    disabled={reviewBusyId === manager._id}
                    onClick={() => reviewManager(manager._id, 'approved')}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    disabled={reviewBusyId === manager._id}
                    onClick={() => reviewManager(manager._id, 'rejected')}
                  >
                    Reject
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="list-grid">
        {societies.map((society) => (
          <article className="item-card" key={society._id}>
            <h3>{society.name}</h3>
            <p>
              Society Code: <strong>{society.inviteCode}</strong>
            </p>
            <p>
              Manager ID: <strong>{society.managerSignupId}</strong>
            </p>
            <p className="muted">
              Managers: {(society.managers || []).map((manager) => manager?.email || manager).join(', ') || 'None'}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
