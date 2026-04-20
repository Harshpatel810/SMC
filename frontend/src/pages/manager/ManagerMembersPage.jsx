import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function ManagerMembersPage() {
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    const load = async () => {
      const { data } = await api.get('/join-requests?status=approved');
      setRequests(data);
    };
    load();
  }, []);

  return (
    <section className="stack-lg">
      <h2>Approved Members</h2>
      <div className="list-grid">
        {requests.map((item) => (
          <article className="item-card" key={item._id}>
            <h3>{item.user?.fullName || item.name}</h3>
            <p>{item.user?.email}</p>
            <p>{item.phone}</p>
            <p>Flat {item.flatNumber}, {item.buildingName}</p>
            <p className="muted">Society: {item.society?.name}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
