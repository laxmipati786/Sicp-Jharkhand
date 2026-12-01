import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errorText } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { date, label } from '../../constants';
import StatusBadge from '../../components/StatusBadge';

const SUPPORT_TYPES = ['mentorship', 'funding', 'prototyping', 'testing', 'tech_transfer'];
const KINDS = ['deliverable', 'approval', 'testing', 'implementation'];

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [ms, setMs] = useState({ title: '', kind: 'deliverable', dueDate: '', deliverable: '' });
  const [offer, setOffer] = useState({ type: 'mentorship', details: '', amount: '' });
  const [ip, setIp] = useState({ type: 'patent', title: '' });
  const chatEnd = useRef(null);

  const load = () => api.get(`/projects/${id}`).then((r) => setData(r.data)).catch((e) => setError(errorText(e)));
  const loadChat = () => api.get(`/projects/${id}/messages`).then((r) => setMessages(r.data)).catch(() => {});

  useEffect(() => {
    load();
    loadChat();
    const t = setInterval(loadChat, 8000); // refresh chat every 8 seconds
    return () => clearInterval(t);
  }, [id]);

  useEffect(() => { chatEnd.current?.scrollIntoView({ block: 'nearest' }); }, [messages.length]);

  const run = async (fn, after) => {
    setError('');
    try { await fn(); after?.(); await load(); } catch (e) { setError(errorText(e)); }
  };

  if (error && !data) return <p className="form__error">{error}</p>;
  if (!data) return <p className="muted">Loading...</p>;

  const { project, partnerships } = data;
  const isOwner = user.role === 'university' && String(project.university._id) === String(user.id);
  const staff = ['admin', 'government'].includes(user.role);
  const active = project.status === 'active';

  return (
    <>
      <Link to="/projects" className="back">Back to projects</Link>
      <div className="row">
        <h1>{project.problem.title}</h1>
        <StatusBadge status={active ? 'in_progress' : 'completed'} />
      </div>
      <p className="muted">
        {project.problem.domain} | {project.university.organization || project.university.name} | <Link to={`/problems/${project.problem._id}`}>View original problem</Link>
      </p>
      {error && <p className="form__error" role="alert">{error}</p>}

      <div className="grid-2">
        {/* ---------- Milestones ---------- */}
        <section className="card">
          <h2>Milestones</h2>
          <ul className="list">
            {project.milestones.map((m) => (
              <li key={m._id} className="milestone">
                <div className="row">
                  <strong>{m.title}</strong>
                  <StatusBadge status={m.status} />
                </div>
                <span className="muted">{label(m.kind)}{m.dueDate && ` | due ${date(m.dueDate)}`}</span>
                {m.deliverable && <p className="prose">{m.deliverable}</p>}
                {active && (
                  <div className="row row--start">
                    {isOwner && ['pending', 'rejected'].includes(m.status) && (
                      <button className="button button--ghost button--small" onClick={() => run(() => api.patch(`/projects/${id}/milestones/${m._id}`, { status: 'in_progress' }))}>Start</button>
                    )}
                    {isOwner && ['in_progress', 'rejected'].includes(m.status) && (
                      <button className="button button--small" onClick={() => run(() => api.patch(`/projects/${id}/milestones/${m._id}`, { status: 'submitted' }))}>Submit for approval</button>
                    )}
                    {staff && m.status === 'submitted' && (
                      <>
                        <button className="button button--small" onClick={() => run(() => api.patch(`/projects/${id}/milestones/${m._id}`, { status: 'approved' }))}>Approve</button>
                        <button className="button button--danger button--small" onClick={() => run(() => api.patch(`/projects/${id}/milestones/${m._id}`, { status: 'rejected' }))}>Send back</button>
                      </>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>

          {isOwner && active && (
            <form className="form" onSubmit={(e) => { e.preventDefault(); run(() => api.post(`/projects/${id}/milestones`, ms), () => setMs({ title: '', kind: 'deliverable', dueDate: '', deliverable: '' })); }}>
              <h3>Add a milestone</h3>
              <label htmlFor="mt">Title</label>
              <input id="mt" value={ms.title} onChange={(e) => setMs({ ...ms, title: e.target.value })} required />
              <div className="form__row">
                <div>
                  <label htmlFor="mk">Type</label>
                  <select id="mk" value={ms.kind} onChange={(e) => setMs({ ...ms, kind: e.target.value })}>
                    {KINDS.map((k) => <option key={k} value={k}>{label(k)}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="md">Due date</label>
                  <input id="md" type="date" value={ms.dueDate} onChange={(e) => setMs({ ...ms, dueDate: e.target.value })} />
                </div>
              </div>
              <label htmlFor="mdel">Deliverable</label>
              <input id="mdel" value={ms.deliverable} onChange={(e) => setMs({ ...ms, deliverable: e.target.value })} />
              <button className="button button--small" type="submit">Add milestone</button>
            </form>
          )}

          {staff && active && (
            <p><button className="button" onClick={() => run(() => api.patch(`/projects/${id}/complete`))}>Mark project complete</button></p>
          )}
        </section>

        <div className="stack">
          {/* ---------- Team ---------- */}
          <section className="card">
            <h2>Team</h2>
            {project.team?.members?.length ? (
              <ul className="plain">
                {project.team.members.map((m) => <li key={m.email || m.name}>{m.name} <span className="muted">{m.email}</span></li>)}
              </ul>
            ) : <p className="muted">No team listed.</p>}
            {project.team?.mentor?.name && <p className="muted">Faculty mentor: {project.team.mentor.name}</p>}
          </section>

          {/* ---------- Industry support ---------- */}
          <section className="card">
            <h2>Industry and CSR support</h2>
            {partnerships.length === 0 ? <p className="muted">No offers yet.</p> : (
              <ul className="list">
                {partnerships.map((p) => (
                  <li key={p._id}>
                    <div className="row">
                      <strong>{p.partner?.organization || p.partner?.name}</strong>
                      <StatusBadge status={p.status === 'offered' ? 'submitted' : p.status === 'accepted' ? 'completed' : 'rejected'} />
                    </div>
                    <span className="muted">{label(p.type)}{p.amount != null && ` | INR ${p.amount.toLocaleString('en-IN')}`}</span>
                    {p.details && <p className="prose">{p.details}</p>}
                    {p.status === 'offered' && (isOwner || staff) && (
                      <div className="row row--start">
                        <button className="button button--small" onClick={() => run(() => api.patch(`/projects/${id}/partnerships/${p._id}`, { status: 'accepted' }))}>Accept</button>
                        <button className="button button--ghost button--small" onClick={() => run(() => api.patch(`/projects/${id}/partnerships/${p._id}`, { status: 'declined' }))}>Decline</button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {user.role === 'industry' && active && (
              <form className="form" onSubmit={(e) => { e.preventDefault(); run(() => api.post(`/projects/${id}/partnerships`, offer), () => setOffer({ type: 'mentorship', details: '', amount: '' })); }}>
                <h3>Offer support</h3>
                <label htmlFor="ot">Type of support</label>
                <select id="ot" value={offer.type} onChange={(e) => setOffer({ ...offer, type: e.target.value })}>
                  {SUPPORT_TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}
                </select>
                <label htmlFor="od">What can you provide?</label>
                <textarea id="od" rows={3} value={offer.details} onChange={(e) => setOffer({ ...offer, details: e.target.value })} />
                {offer.type === 'funding' && (
                  <>
                    <label htmlFor="oa">Amount (INR)</label>
                    <input id="oa" type="number" min="0" value={offer.amount} onChange={(e) => setOffer({ ...offer, amount: e.target.value })} />
                  </>
                )}
                <button className="button button--small" type="submit">Send offer</button>
              </form>
            )}
          </section>

          {/* ---------- Innovation outcomes ---------- */}
          <section className="card">
            <h2>Innovation outcomes</h2>
            {project.ip.length === 0 ? <p className="muted">No patents, startups or papers recorded yet.</p> : (
              <ul className="plain">{project.ip.map((x) => <li key={x._id}><strong>{label(x.type)}:</strong> {x.title}</li>)}</ul>
            )}
            {isOwner && (
              <form className="form" onSubmit={(e) => { e.preventDefault(); run(() => api.post(`/projects/${id}/ip`, ip), () => setIp({ type: 'patent', title: '' })); }}>
                <div className="form__row">
                  <select aria-label="Outcome type" value={ip.type} onChange={(e) => setIp({ ...ip, type: e.target.value })}>
                    {['patent', 'startup', 'paper', 'other'].map((t) => <option key={t} value={t}>{label(t)}</option>)}
                  </select>
                  <input aria-label="Outcome title" placeholder="Title" value={ip.title} onChange={(e) => setIp({ ...ip, title: e.target.value })} required />
                </div>
                <button className="button button--small" type="submit">Record outcome</button>
              </form>
            )}
          </section>
        </div>
      </div>

      {/* ---------- Chat ---------- */}
      <section className="card chat">
        <h2>Project discussion</h2>
        <div className="chat__log" role="log" aria-live="polite">
          {messages.length === 0 && <p className="muted">No messages yet. Start the conversation.</p>}
          {messages.map((m) => (
            <div key={m._id} className={`chat__msg ${m.sender?._id === user.id ? 'chat__msg--me' : ''}`}>
              <span className="chat__who">{m.sender?.name} ({label(m.sender?.role)}) | {new Date(m.createdAt).toLocaleString('en-IN')}</span>
              <p>{m.text}</p>
            </div>
          ))}
          <div ref={chatEnd} />
        </div>
        <form className="chat__form" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; run(() => api.post(`/projects/${id}/messages`, { text }), () => { setText(''); loadChat(); }); }}>
          <input aria-label="Message" placeholder="Write a message" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="button button--small" type="submit">Send</button>
        </form>
      </section>
    </>
  );
}
