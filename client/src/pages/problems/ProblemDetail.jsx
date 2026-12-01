import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errorText, fileUrl } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { date } from '../../constants';
import StatusBadge from '../../components/StatusBadge';

export default function ProblemDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [problem, setProblem] = useState(null);
  const [project, setProject] = useState(null);
  const [universities, setUniversities] = useState([]);
  const [pick, setPick] = useState('');
  const [error, setError] = useState('');

  const load = () =>
    api.get(`/problems/${id}`).then((r) => setProblem(r.data)).catch((e) => setError(errorText(e)));

  useEffect(() => {
    load();
    api.get('/projects', { params: { problem: id } }).then((r) => setProject(r.data[0] || null)).catch(() => {});
    if (user.role === 'admin') api.get('/users', { params: { role: 'university' } }).then((r) => setUniversities(r.data));
  }, [id]);

  const act = (fn) => async () => {
    setError('');
    try { await fn(); await load(); } catch (e) { setError(errorText(e)); }
  };

  if (error && !problem) return <p className="form__error">{error}</p>;
  if (!problem) return <p className="muted">Loading...</p>;

  const loc = problem.location || {};
  const staff = ['admin', 'government'].includes(user.role);

  return (
    <>
      <Link to="/problems" className="back">Back to problems</Link>
      <div className="row">
        <h1>{problem.title}</h1>
        <StatusBadge status={problem.status} />
      </div>
      {error && <p className="form__error" role="alert">{error}</p>}

      <div className="grid-2">
        <section className="card">
          <h2>Description</h2>
          <p className="prose">{problem.description}</p>
          <p className="muted">
            Submitted by {problem.submittedBy?.name} on {date(problem.createdAt)}
            {[loc.village, loc.block, loc.district].filter(Boolean).length > 0 && ` | ${[loc.village, loc.block, loc.district].filter(Boolean).join(', ')}`}
          </p>
          {loc.lat && (
            <p className="muted">GPS: {loc.lat}, {loc.lng} (<a href={`https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=15/${loc.lat}/${loc.lng}`} target="_blank" rel="noreferrer">open map</a>)</p>
          )}
          {problem.attachments?.length > 0 && (
            <div className="attachments">
              {problem.attachments.map((a) =>
                a.type === 'image' ? (
                  <a key={a.url} href={fileUrl(a.url)} target="_blank" rel="noreferrer"><img src={fileUrl(a.url)} alt={a.name} /></a>
                ) : a.type === 'video' ? (
                  <video key={a.url} src={fileUrl(a.url)} controls />
                ) : (
                  <a key={a.url} href={fileUrl(a.url)} target="_blank" rel="noreferrer">{a.name}</a>
                )
              )}
            </div>
          )}
        </section>

        <section className="card">
          <h2>How the portal assessed it</h2>
          <dl className="facts">
            <dt>Domain</dt><dd>{problem.domain}</dd>
            <dt>Urgency</dt><dd>{problem.urgency} of 5</dd>
            <dt>Impact</dt><dd>{problem.impact} of 5</dd>
            <dt>Priority score</dt><dd>{problem.priorityScore} of 100</dd>
            <dt>University</dt><dd>{problem.assignedUniversity ? problem.assignedUniversity.organization || problem.assignedUniversity.name : 'Not assigned yet'}</dd>
          </dl>
          {problem.duplicateOf && (
            <p>Similar to <Link to={`/problems/${problem.duplicateOf._id}`}>{problem.duplicateOf.title}</Link>.</p>
          )}
          {project && <p><Link className="button button--small" to={`/projects/${project._id}`}>Open project</Link></p>}

          {user.role === 'university' && problem.status === 'assigned' && (
            <Link className="button" to={`/proposals/new?problem=${problem._id}`}>Form team and write proposal</Link>
          )}

          {user.role === 'admin' && !['in_progress', 'completed'].includes(problem.status) && (
            <div className="form">
              <label htmlFor="uni">Assign to a university</label>
              <select id="uni" value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">Choose...</option>
                {universities.map((u) => (
                  <option key={u._id} value={u._id}>{u.organization || u.name}{u.expertise?.length ? ` (${u.expertise.join(', ')})` : ''}</option>
                ))}
              </select>
              <button className="button button--small" disabled={!pick} onClick={act(() => api.post(`/problems/${id}/assign`, { university: pick }))}>Assign</button>
            </div>
          )}

          {staff && ['submitted', 'validated', 'duplicate'].includes(problem.status) && (
            <p><button className="button button--danger button--small" onClick={act(() => api.patch(`/problems/${id}/status`, { status: 'rejected' }))}>Reject this problem</button></p>
          )}
        </section>
      </div>
    </>
  );
}
