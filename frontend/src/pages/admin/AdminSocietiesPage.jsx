import { useEffect, useState } from 'react';
import api from '../../api/client';

const initial = {
  name: '',
  address: '',
  managerEmail: '',
  managerName: '',
  managerPassword: '',
};

const addManagerInitial = {
  societyId: '',
  managerEmail: '',
  managerName: '',
  managerPassword: '',
};

export default function AdminSocietiesPage() {
  const [form, setForm] = useState(initial);
  const [addManagerForm, setAddManagerForm] = useState(addManagerInitial);
  const [societies, setSocieties] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [managerMessage, setManagerMessage] = useState('');
  const [managerError, setManagerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [managerBusy, setManagerBusy] = useState(false);

  const load = async () => {
    const [socRes] = await Promise.all([api.get('/societies')]);
    setSocieties(socRes.data);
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
        managerEmail: form.managerEmail.trim().toLowerCase(),
        managerName: form.managerName.trim(),
        managerPassword: form.managerPassword.trim() || undefined,
        address: form.address.trim(),
      });
      const generatedText = data.generatedPassword ? ` Generated manager password: ${data.generatedPassword}` : '';
      setMessage(`Society created successfully.${generatedText}`);
      setForm(initial);
      await load();
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to create society.');
    } finally {
      setBusy(false);
    }
  };

  const addManager = async (event) => {
    event.preventDefault();
    setManagerError('');
    setManagerMessage('');
    setManagerBusy(true);

    try {
      const { data } = await api.post(`/societies/${addManagerForm.societyId}/managers`, {
        managerEmail: addManagerForm.managerEmail.trim().toLowerCase(),
        managerName: addManagerForm.managerName.trim(),
        managerPassword: addManagerForm.managerPassword.trim() || undefined,
      });
      const generatedText = data.generatedPassword ? ` Generated manager password: ${data.generatedPassword}` : '';
      setManagerMessage(`Manager added successfully.${generatedText}`);
      setAddManagerForm(addManagerInitial);
      await load();
    } catch (apiError) {
      setManagerError(apiError?.response?.data?.message || 'Failed to add manager.');
    } finally {
      setManagerBusy(false);
    }
  };

  return (
    <section className="stack-lg">
      <h2>Society Administration</h2>
      <p className="muted">Create societies with manager email/password. You can add multiple managers per society.</p>

      <form className="form-grid" onSubmit={submit}>
        <input required placeholder="Society Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
        <input required placeholder="Manager Email" value={form.managerEmail} onChange={(e) => setForm((p) => ({ ...p, managerEmail: e.target.value }))} />
        <input placeholder="Manager Name (optional)" value={form.managerName} onChange={(e) => setForm((p) => ({ ...p, managerName: e.target.value }))} />
        <input placeholder="Manager Password (leave blank to auto-generate)" value={form.managerPassword} onChange={(e) => setForm((p) => ({ ...p, managerPassword: e.target.value }))} />
        <input placeholder="Address" value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
        {message ? <p className="success-chip">{message}</p> : null}
        {error ? <p className="error-text">{error}</p> : null}
        <button className="btn full" type="submit" disabled={busy}>{busy ? 'Creating...' : 'Create Society'}</button>
      </form>

      <form className="form-grid" onSubmit={addManager}>
        <select required value={addManagerForm.societyId} onChange={(e) => setAddManagerForm((p) => ({ ...p, societyId: e.target.value }))}>
          <option value="">Select Society</option>
          {societies.map((society) => (
            <option key={society._id} value={society._id}>{society.name}</option>
          ))}
        </select>
        <input required placeholder="Manager Email" value={addManagerForm.managerEmail} onChange={(e) => setAddManagerForm((p) => ({ ...p, managerEmail: e.target.value }))} />
        <input placeholder="Manager Name (optional)" value={addManagerForm.managerName} onChange={(e) => setAddManagerForm((p) => ({ ...p, managerName: e.target.value }))} />
        <input placeholder="Manager Password (leave blank to auto-generate)" value={addManagerForm.managerPassword} onChange={(e) => setAddManagerForm((p) => ({ ...p, managerPassword: e.target.value }))} />
        {managerMessage ? <p className="success-chip">{managerMessage}</p> : null}
        {managerError ? <p className="error-text">{managerError}</p> : null}
        <button className="btn full" type="submit" disabled={managerBusy}>{managerBusy ? 'Adding...' : 'Add Manager to Society'}</button>
      </form>

      <div className="list-grid">
        {societies.map((society) => (
          <article className="item-card" key={society._id}>
            <h3>{society.name}</h3>
            <p>Invite: <strong>{society.inviteCode}</strong></p>
            <p className="muted">Managers: {(society.managers || []).map((manager) => manager?.email || manager).join(', ') || 'None'}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
