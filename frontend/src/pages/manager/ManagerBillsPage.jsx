import { useEffect, useState } from 'react';
import api from '../../api/client';

const initial = {
  societyId: '',
  title: '',
  month: '',
  year: '',
  dueDate: '',
  baseAmount: '',
  extraLabel: '',
  extraAmount: '',
};

export default function ManagerBillsPage() {
  const [form, setForm] = useState(initial);
  const [societies, setSocieties] = useState([]);
  const [bills, setBills] = useState([]);
  const [extraCharges, setExtraCharges] = useState([]);

  const load = async () => {
    const [socRes, billRes] = await Promise.all([api.get('/societies'), api.get('/bills')]);
    setSocieties(socRes.data);
    setBills(billRes.data);
  };

  useEffect(() => {
    load();
  }, []);

  const addExtra = () => {
    if (!form.extraLabel || !form.extraAmount) return;
    setExtraCharges((prev) => [...prev, { label: form.extraLabel, amount: Number(form.extraAmount) }]);
    setForm((prev) => ({ ...prev, extraLabel: '', extraAmount: '' }));
  };

  const submit = async (event) => {
    event.preventDefault();
    await api.post('/bills', {
      societyId: form.societyId,
      title: form.title,
      month: Number(form.month),
      year: Number(form.year),
      dueDate: form.dueDate,
      baseAmount: Number(form.baseAmount),
      extraCharges,
    });
    setForm(initial);
    setExtraCharges([]);
    await load();
  };

  return (
    <section className="stack-lg">
      <h2>Create Maintenance Bill</h2>
      <form className="form-grid" onSubmit={submit}>
        <select required value={form.societyId} onChange={(e) => setForm((p) => ({ ...p, societyId: e.target.value }))}>
          <option value="">Select Society</option>
          {societies.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
        <input required placeholder="Title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
        <input required placeholder="Month" type="number" min="1" max="12" value={form.month} onChange={(e) => setForm((p) => ({ ...p, month: e.target.value }))} />
        <input required placeholder="Year" type="number" min="2000" value={form.year} onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))} />
        <input required type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} />
        <input required placeholder="Base Amount" type="number" min="0" value={form.baseAmount} onChange={(e) => setForm((p) => ({ ...p, baseAmount: e.target.value }))} />

        <input placeholder="Extra Charge Label" value={form.extraLabel} onChange={(e) => setForm((p) => ({ ...p, extraLabel: e.target.value }))} />
        <input placeholder="Extra Amount" type="number" min="0" value={form.extraAmount} onChange={(e) => setForm((p) => ({ ...p, extraAmount: e.target.value }))} />
        <button type="button" className="btn ghost" onClick={addExtra}>Add Extra Charge</button>

        {extraCharges.length > 0 ? (
          <div className="chip-wrap">
            {extraCharges.map((item, index) => (
              <span className="chip" key={`${item.label}-${index}`}>{item.label}: {item.amount}</span>
            ))}
          </div>
        ) : null}

        <button className="btn full" type="submit">Create Bill</button>
      </form>

      <div className="list-grid">
        {bills.map((bill) => (
          <article className="item-card" key={bill._id}>
            <h3>{bill.title}</h3>
            <p>Period: {bill.month}/{bill.year}</p>
            <p>Total: {bill.totalAmount}</p>
            <p className="muted">Due: {new Date(bill.dueDate).toLocaleDateString()}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
