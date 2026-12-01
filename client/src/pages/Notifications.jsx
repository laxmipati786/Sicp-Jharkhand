import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import api from '../api/axios';

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { refreshUnread } = useOutletContext();

  const load = () =>
    api.get('/notifications').then((r) => setItems(r.data.items)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const open = async (n) => {
    if (!n.isRead) await api.patch(`/notifications/${n._id}/read`);
    refreshUnread();
    if (n.link) navigate(n.link);
    else load();
  };

  const readAll = async () => {
    await api.patch('/notifications/read-all');
    refreshUnread();
    load();
  };

  return (
    <>
      <div className="row">
        <h1>Notifications</h1>
        <button className="button button--ghost button--small" onClick={readAll}>Mark all as read</button>
      </div>
      {loading ? <p className="muted">Loading...</p> : items.length === 0 ? (
        <p className="muted">Nothing yet. Updates on your problems and projects will appear here.</p>
      ) : (
        <ul className="list">
          {items.map((n) => (
            <li key={n._id}>
              <button className={`note ${n.isRead ? '' : 'note--new'}`} onClick={() => open(n)}>
                <span>{n.message}</span>
                <time>{new Date(n.createdAt).toLocaleString('en-IN')}</time>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
