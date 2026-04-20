import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function ManagerJoinRequestsPage() {
  const [requests, setRequests] = useState([]);

  const load = async () => {
    const { data } = await api.get('/join-requests?status=pending');
    setRequests(data);
  };

  useEffect(() => {
    load();
  }, []);

  const review = async (id, status) => {
    await api.patch(`/join-requests/${id}/review`, { status });
    await load();
  };

  return (
    <section className="stack-lg">
      <h2>Join Requests</h2>
      <div className="list-grid">
        {requests.map((item) => (
          <article key={item._id} className="item-card">
            <h3>{item.name}</h3>
            <p>{item.society?.name}</p>
            <p>Phone: {item.phone}</p>
            <p>Flat: {item.flatNumber}, {item.buildingName}</p>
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
