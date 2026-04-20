import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function ManagerPaymentsPage() {
  const [payments, setPayments] = useState([]);

  const load = async () => {
    const { data } = await api.get('/payments?status=pending');
    setPayments(data);
  };

  useEffect(() => {
    load();
  }, []);

  const review = async (id, status) => {
    await api.patch(`/payments/${id}/review`, { status });
    await load();
  };

  return (
    <section className="stack-lg">
      <h2>Manual Payment Verification</h2>
      <div className="list-grid">
        {payments.map((item) => (
          <article key={item._id} className="item-card">
            <h3>{item.bill?.title}</h3>
            <p>Resident: {item.user?.fullName}</p>
            <p>Amount: {item.amount}</p>
            <p>Method: {item.method}</p>
            <p>Requested: {new Date(item.createdAt).toLocaleString()}</p>
            <div className="btn-row">
              <button className="btn" onClick={() => review(item._id, 'approved')}>Approve</button>
              <button className="btn ghost" onClick={() => review(item._id, 'rejected')}>Reject</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
