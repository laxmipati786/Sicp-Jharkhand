import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorText } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { DOMAINS, STATUSES, label, date } from '../../constants';
import StatusBadge from '../../components/StatusBadge';

const TITLES = {
  citizen: 'My problems',
  university: 'Assigned challenges',
  industry: 'Problems and projects',
  government: 'All problems',
  admin: 'All problems',
};

export default function ProblemList() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ domain: '', status: '', district: '' });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    api.get('/problems', { params })
      .then((r) => setItems(r.data))
      .catch((e) => setError(errorText(e)))
      .finally(() => setLoading(false));
  }, [filters]);

  const set = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  return (
    <>
      <div className="row">
        <h1>{TITLES[user.role]}</h1>
        {['citizen', 'government', 'admin'].includes(user.role) && <Link className="button button--small" to="/problems/new">Submit a problem</Link>}
      </div>

      <div className="filters">
        <select name="domain" value={filters.domain} onChange={set} aria-label="Domain">
          <option value="">All domains</option>
          {DOMAINS.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select name="status" value={filters.status} onChange={set} aria-label="Status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
        <input name="district" placeholder="District" value={filters.district} onChange={set} aria-label="District" />
      </div>

      {error && <p className="form__error">{error}</p>}
      {loading ? <p className="muted">Loading...</p> : items.length === 0 ? (
        <p className="muted">No problems match yet.{user.role === 'citizen' && ' Submit your first one to get started.'}</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Problem</th><th>Domain</th><th>District</th><th>Priority</th><th>Status</th><th>Submitted</th></tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p._id}>
                  <td><Link to={`/problems/${p._id}`}>{p.title}</Link></td>
                  <td>{p.domain}</td>
                  <td>{p.location?.district || '-'}</td>
                  <td>{p.priorityScore}</td>
                  <td><StatusBadge status={p.status} /></td>
                  <td>{date(p.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
