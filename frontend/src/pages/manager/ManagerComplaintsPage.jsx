import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function ManagerComplaintsPage() {
  const [complaints, setComplaints] = useState([]);

  const load = async () => {
    const { data } = await api.get('/complaints');
    setComplaints(data);
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    await api.patch(`/complaints/${id}`, { status });
    await load();
  };

  return (
    <section className="stack-lg">
      <h2>Complaints Management</h2>
      <div className="list-grid">
        {complaints.map((item) => (
          <article className="item-card" key={item._id}>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
            <p>Resident: {item.user?.fullName}</p>
            <p>Status: <strong>{item.status}</strong></p>
            <div className="btn-row">
              <button className="btn ghost" onClick={() => updateStatus(item._id, 'in_progress')}>In Progress</button>
              <button className="btn" onClick={() => updateStatus(item._id, 'resolved')}>Resolve</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
