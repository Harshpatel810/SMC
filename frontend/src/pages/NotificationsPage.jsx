import { useEffect, useState } from 'react';
import api from '../api/client';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);

  const load = async () => {
    const { data } = await api.get('/notifications');
    setItems(data);
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    setItems((prev) => prev.map((item) => (item._id === id ? { ...item, isRead: true } : item)));
  };

  return (
    <section className="stack-lg">
      <div className="page-head">
        <div>
          <p className="eyebrow">Activity</p>
          <h2>Notifications</h2>
          <p className="muted">All system updates in one place.</p>
        </div>
      </div>

      <section className="panel">
        <div className="table-wrap table-force">
          <table>
            <thead>
              <tr>
                <th>Message</th>
                <th>Type</th>
                <th>Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item._id} className={item.isRead ? 'row-muted' : ''}>
                  <td>{item.message}</td>
                  <td>{item.type}</td>
                  <td>{new Date(item.createdAt).toLocaleString()}</td>
                  <td>
                    <span className={item.isRead ? 'status-badge pending' : 'status-badge verifying'}>
                      {item.isRead ? 'Read' : 'Unread'}
                    </span>
                  </td>
                  <td>
                    {!item.isRead ? (
                      <button className="btn ghost" onClick={() => markRead(item._id)}>
                        Mark Read
                      </button>
                    ) : (
                      <span className="muted">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="table-mobile-force notification-list">
          {items.map((item) => (
            <div key={item._id} className={`notification-row ${item.isRead ? 'read' : ''}`}>
              <div className="notification-main">
                <p>{item.message}</p>
                <p className="muted">{item.type} · {new Date(item.createdAt).toLocaleString()}</p>
              </div>
              {!item.isRead ? (
                <button className="btn ghost" onClick={() => markRead(item._id)}>
                  Mark Read
                </button>
              ) : (
                <span className="status-badge pending">Read</span>
              )}
            </div>
          ))}
        </div>

        {items.length === 0 ? <p className="muted">No notifications yet.</p> : null}
      </section>
    </section>
  );
}
