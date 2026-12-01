import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorText } from '../../api/axios';
import { date } from '../../constants';
import StatusBadge from '../../components/StatusBadge';

export default function ProjectList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/projects').then((r) => setItems(r.data)).catch((e) => setError(errorText(e))).finally(() => setLoading(false));
  }, []);

  return (
    <>
      <h1>Projects</h1>
      {error && <p className="form__error">{error}</p>}
      {loading ? <p className="muted">Loading...</p> : items.length === 0 ? (
        <p className="muted">No projects yet. A project starts when a university proposal is approved.</p>
      ) : (
        <div className="cards">
          {items.map((p) => {
            const done = p.milestones.filter((m) => m.status === 'approved').length;
            const pct = p.milestones.length ? Math.round((done / p.milestones.length) * 100) : 0;
            return (
              <Link className="card card--link" to={`/projects/${p._id}`} key={p._id}>
                <div className="row">
                  <h2>{p.problem?.title}</h2>
                  <StatusBadge status={p.status === 'active' ? 'in_progress' : 'completed'} />
                </div>
                <p className="muted">{p.problem?.domain} | {p.university?.organization || p.university?.name} | started {date(p.createdAt)}</p>
                <div className="progress" aria-label={`${pct}% of milestones approved`}><span style={{ width: `${pct}%` }} /></div>
                <p className="muted">{done} of {p.milestones.length} milestones approved</p>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
