import { useEffect, useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function UserNoticesPage() {
  const { activeSocietyId } = useAuth();
  const [notices, setNotices] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setError('');
      try {
        const { data } = await api.get('/notices', {
          params: activeSocietyId ? { societyId: activeSocietyId } : undefined,
        });
        setNotices(data);
      } catch (apiError) {
        setError(apiError?.response?.data?.message || 'Unable to load notices.');
      }
    };

    load();
  }, [activeSocietyId]);

  return (
    <section className="stack-lg">
      <div className="page-head">
        <div>
          <p className="eyebrow">Announcements</p>
          <h2>Society Notices</h2>
          <p className="muted">Official updates from your society managers.</p>
        </div>
      </div>
      {error ? <p className="error-text">{error}</p> : null}

      <div className="timeline-list">
        {notices.map((item) => (
          <article key={item._id} className="timeline-item">
            <div className="timeline-date">
              <p>{new Date(item.createdAt).toLocaleDateString()}</p>
              <span>{new Date(item.createdAt).toLocaleTimeString()}</span>
            </div>
            <div className="timeline-content">
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <p className="muted">{item.society?.name}</p>
            </div>
          </article>
        ))}
      </div>

      {notices.length === 0 && !error ? <p className="muted">No notices available yet.</p> : null}
    </section>
  );
}
