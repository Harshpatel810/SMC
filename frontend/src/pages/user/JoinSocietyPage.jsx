import { useEffect, useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const initial = { inviteCode: '', name: '', phone: '', flatNumber: '', buildingName: '' };

export default function JoinSocietyPage() {
  const { user, refreshMe } = useAuth();
  const [form, setForm] = useState(initial);
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm((prev) => ({ ...prev, name: user?.fullName || '', phone: user?.phone || '' }));
  }, [user]);

  const loadRequests = async () => {
    const { data } = await api.get('/join-requests');
    setRequests(data);
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await api.post('/join-requests', {
        ...form,
        inviteCode: form.inviteCode.trim().toUpperCase(),
        name: form.name.trim(),
        phone: form.phone.trim(),
        flatNumber: form.flatNumber.trim(),
        buildingName: form.buildingName.trim(),
      });
      setMessage('Join request submitted successfully.');
      await loadRequests();
      await refreshMe();
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to submit join request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="stack-lg">
      <h2>Join Society</h2>
      <form className="form-grid" onSubmit={onSubmit}>
        <input name="inviteCode" value={form.inviteCode} onChange={onChange} placeholder="Invite Code" required />
        <input name="name" value={form.name} onChange={onChange} placeholder="Name" required />
        <input name="phone" value={form.phone} onChange={onChange} placeholder="Phone" required />
        <input name="flatNumber" value={form.flatNumber} onChange={onChange} placeholder="Flat Number" required />
        <input name="buildingName" value={form.buildingName} onChange={onChange} placeholder="Building Name" required />
        {message ? <p className="success-chip">{message}</p> : null}
        {error ? <p className="error-text">{error}</p> : null}
        <button className="btn full" type="submit" disabled={busy}>{busy ? 'Submitting...' : 'Submit Request'}</button>
      </form>

      <div className="list-grid">
        {requests.map((req) => (
          <article className="item-card" key={req._id}>
            <h3>{req.society?.name}</h3>
            <p>Status: <strong>{req.status}</strong></p>
            <p className="muted">Flat {req.flatNumber}, {req.buildingName}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
