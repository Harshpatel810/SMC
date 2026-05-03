import { useEffect, useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const initial = { billId: '', method: 'upi', amount: '', referenceNote: '' };

export default function PaymentRequestsPage() {
  const { activeSocietyId } = useAuth();
  const [bills, setBills] = useState([]);
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState(initial);

  const statusClassName = (status) => {
    if (status === 'approved') return 'status-badge fulfilled';
    if (status === 'pending') return 'status-badge verifying';
    if (status === 'rejected') return 'status-badge rejected';
    return 'status-badge pending';
  };

  const load = async () => {
    const params = activeSocietyId ? { societyId: activeSocietyId } : undefined;
    const [billsRes, requestsRes] = await Promise.all([api.get('/bills', { params }), api.get('/payments', { params })]);
    setBills(billsRes.data);
    setRequests(requestsRes.data);
  };

  useEffect(() => {
    load();
  }, [activeSocietyId]);

  const submit = async (event) => {
    event.preventDefault();
    await api.post('/payments/request', {
      ...form,
      amount: Number(form.amount),
    });
    setForm(initial);
    await load();
  };

  return (
    <section className="stack-lg">
      <div className="page-head">
        <div>
          <p className="eyebrow">Payments</p>
          <h2>Payment Requests</h2>
          <p className="muted">Submit payment proof and track approval status professionally.</p>
        </div>
      </div>

      <section className="split-layout split-stack">
        <div className="panel">
          <h3>Submit New Request</h3>
          <form className="stack-md" onSubmit={submit}>
            <select required value={form.billId} onChange={(e) => setForm((p) => ({ ...p, billId: e.target.value }))}>
              <option value="">Select Bill</option>
              {bills.map((bill) => (
                <option key={bill._id} value={bill._id}>{bill.title} ({bill.month}/{bill.year})</option>
              ))}
            </select>

            <select value={form.method} onChange={(e) => setForm((p) => ({ ...p, method: e.target.value }))}>
              <option value="upi">UPI</option>
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>

            <input required placeholder="Amount" type="number" min="0" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} />
            <input placeholder="Reference / Note" value={form.referenceNote} onChange={(e) => setForm((p) => ({ ...p, referenceNote: e.target.value }))} />
            <button className="btn full" type="submit">Submit Payment Request</button>
          </form>
        </div>

        <div className="panel">
          <h3>Request History</h3>
          <div className="table-wrap table-force">
            <table>
              <thead>
                <tr>
                  <th>Bill</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((item) => (
                  <tr key={item._id}>
                    <td>{item.bill?.title}</td>
                    <td>{item.amount}</td>
                    <td>{item.method}</td>
                    <td><span className={statusClassName(item.status)}>{item.status}</span></td>
                    <td>{new Date(item.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards table-mobile-force">
            {requests.map((item) => (
              <article className="item-card" key={item._id}>
                <h3>{item.bill?.title}</h3>
                <p>Amount: {item.amount}</p>
                <p>Method: {item.method}</p>
                <p>Status: <span className={statusClassName(item.status)}>{item.status}</span></p>
                <p className="muted">{new Date(item.createdAt).toLocaleString()}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </section>
  );
}
