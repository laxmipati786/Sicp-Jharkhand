import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorText } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { date } from '../../constants';
import StatusBadge from '../../components/StatusBadge';

export default function ProposalList() {
  const { user } = useAuth();
  const staff = ['admin', 'government'].includes(user.role);
  const [items, setItems] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () =>
    api.get('/proposals').then((r) => setItems(r.data)).catch((e) => setError(errorText(e))).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const review = async (id, status) => {
    setError('');
    try {
      await api.patch(`/proposals/${id}/review`, { status, reviewNote: notes[id] });
      load();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <>
      <h1>{staff ? 'Review proposals' : 'My proposals'}</h1>
      {error && <p className="form__error" role="alert">{error}</p>}
      {loading ? <p className="muted">Loading...</p> : items.length === 0 ? (
        <p className="muted">{staff ? 'No proposals to review yet.' : 'You have not submitted a proposal yet. Open an assigned challenge to start one.'}</p>
      ) : (
        <div className="stack">
          {items.map((p) => (
            <article className="card" key={p._id}>
              <div className="row">
                <h2>{p.title}</h2>
                <StatusBadge status={p.status} />
              </div>
              <p className="muted">
                For <Link to={`/problems/${p.problem?._id}`}>{p.problem?.title}</Link> | {p.submittedBy?.organization || p.submittedBy?.name} | {date(p.createdAt)}
              </p>
              <p className="prose">{p.summary}</p>
              {p.methodology && <p className="prose"><strong>Approach:</strong> {p.methodology}</p>}
              <p className="muted">
                {p.timeline && `Timeline: ${p.timeline}. `}{p.budget != null && `Budget: INR ${p.budget.toLocaleString('en-IN')}. `}
                {p.team?.members?.length > 0 && `Team: ${p.team.members.map((m) => m.name).join(', ')}.`}
                {p.team?.mentor?.name && ` Mentor: ${p.team.mentor.name}.`}
              </p>
              {p.reviewNote && <p><strong>Reviewer note:</strong> {p.reviewNote}</p>}

              {staff && p.status === 'submitted' && (
                <div className="form">
                  <label htmlFor={`n${p._id}`}>Note for the team (optional)</label>
                  <input id={`n${p._id}`} value={notes[p._id] || ''} onChange={(e) => setNotes({ ...notes, [p._id]: e.target.value })} />
                  <div className="row row--start">
                    <button className="button button--small" onClick={() => review(p._id, 'approved')}>Approve and start project</button>
                    <button className="button button--danger button--small" onClick={() => review(p._id, 'rejected')}>Reject</button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
