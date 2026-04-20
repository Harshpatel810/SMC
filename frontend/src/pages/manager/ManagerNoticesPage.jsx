import { useEffect, useState } from 'react';
import api from '../../api/client';

const initial = { societyId: '', title: '', description: '' };

export default function ManagerNoticesPage() {
  const [societies, setSocieties] = useState([]);
  const [notices, setNotices] = useState([]);
  const [form, setForm] = useState(initial);

  const load = async () => {
    const [socRes, noticeRes] = await Promise.all([api.get('/societies'), api.get('/notices')]);
    setSocieties(socRes.data);
    setNotices(noticeRes.data);
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    await api.post('/notices', form);
    setForm(initial);
    await load();
  };

  return (
    <section className="stack-lg">
      <h2>Post Notices</h2>
      <form className="form-grid" onSubmit={submit}>
        <select required value={form.societyId} onChange={(e) => setForm((p) => ({ ...p, societyId: e.target.value }))}>
          <option value="">Select Society</option>
          {societies.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
        </select>
        <input required placeholder="Title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
        <textarea required placeholder="Description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        <button className="btn full" type="submit">Publish Notice</button>
      </form>

      <div className="list-grid">
        {notices.map((item) => (
          <article key={item._id} className="item-card">
            <h3>{item.title}</h3>
            <p>{item.description}</p>
            <p className="muted">{item.society?.name} · {new Date(item.createdAt).toLocaleString()}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
