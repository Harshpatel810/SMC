import { useEffect, useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const initial = { societyId: '', title: '', description: '' };

export default function UserComplaintsPage() {
  const { activeSocietyId } = useAuth();
  const [societies, setSocieties] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [form, setForm] = useState(initial);

  const load = async () => {
    const [societiesRes, complaintsRes] = await Promise.all([
      api.get('/societies'),
      api.get('/complaints', { params: activeSocietyId ? { societyId: activeSocietyId } : undefined }),
    ]);
    setSocieties(societiesRes.data);
    setComplaints(complaintsRes.data);
    setForm((prev) => ({ ...prev, societyId: activeSocietyId || prev.societyId }));
  };

  useEffect(() => {
    load();
  }, [activeSocietyId]);

  const submit = async (event) => {
    event.preventDefault();
    await api.post('/complaints', {
      ...form,
      societyId: form.societyId || activeSocietyId,
    });
    setForm(initial);
    await load();
  };

  return (
    <section className="stack-lg">
      <h2>Complaints</h2>
      <form className="form-grid" onSubmit={submit}>
        <select required value={form.societyId} onChange={(e) => setForm((p) => ({ ...p, societyId: e.target.value }))}>
          <option value="">Select Society</option>
          {societies.map((society) => (
            <option key={society._id} value={society._id}>{society.name}</option>
          ))}
        </select>
        <input required placeholder="Title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
        <textarea required placeholder="Description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        <button className="btn full" type="submit">Submit Complaint</button>
      </form>

      <div className="list-grid">
        {complaints.map((item) => (
          <article key={item._id} className="item-card">
            <h3>{item.title}</h3>
            <p>Status: {item.status}</p>
            <p>{item.description}</p>
            <p className="muted">{new Date(item.createdAt).toLocaleString()}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
