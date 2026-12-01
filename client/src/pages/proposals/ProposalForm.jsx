import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { errorText } from '../../api/axios';

// "Name, email" per line -> [{ name, email }]
const parsePeople = (text) =>
  text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [name, email] = l.split(',').map((s) => s.trim());
    return { name, email };
  });

export default function ProposalForm() {
  const [params] = useSearchParams();
  const problemId = params.get('problem');
  const navigate = useNavigate();

  const [problem, setProblem] = useState(null);
  const [form, setForm] = useState({ title: '', summary: '', methodology: '', timeline: '', budget: '', members: '', mentor: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (problemId) api.get(`/problems/${problemId}`).then((r) => setProblem(r.data)).catch((e) => setError(errorText(e)));
  }, [problemId]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const members = parsePeople(form.members);
    if (!members.length) return setError('Add at least one team member (one per line: Name, email).');
    if (!form.title.trim() || !form.summary.trim()) return setError('Title and summary are required.');

    setBusy(true);
    try {
      const team = await api.post('/teams', { problem: problemId, members, mentor: parsePeople(form.mentor)[0] });
      await api.post('/proposals', {
        problem: problemId, team: team.data._id, title: form.title, summary: form.summary,
        methodology: form.methodology, timeline: form.timeline, budget: form.budget,
      });
      navigate('/proposals');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (!problemId) return <p className="muted">Open a challenge first, then choose "Form team and write proposal". <Link to="/problems">Go to challenges</Link></p>;

  return (
    <>
      <h1>Team and proposal</h1>
      {problem && <p className="muted">For: <Link to={`/problems/${problem._id}`}>{problem.title}</Link></p>}

      <form className="form card form--wide" onSubmit={onSubmit} noValidate>
        {error && <p className="form__error" role="alert">{error}</p>}

        <h2>Multidisciplinary team</h2>
        <label htmlFor="members">Students and faculty (one per line: Name, email)</label>
        <textarea id="members" name="members" rows={4} placeholder={'Asha Kumari, asha@example.com\nRavi Oraon, ravi@example.com'} value={form.members} onChange={onChange} />
        <label htmlFor="mentor">Faculty mentor (Name, email)</label>
        <input id="mentor" name="mentor" value={form.mentor} onChange={onChange} />

        <h2>Proposal</h2>
        <label htmlFor="title">Proposal title</label>
        <input id="title" name="title" value={form.title} onChange={onChange} />
        <label htmlFor="summary">Summary of the solution</label>
        <textarea id="summary" name="summary" rows={4} value={form.summary} onChange={onChange} />
        <label htmlFor="methodology">Approach and methodology</label>
        <textarea id="methodology" name="methodology" rows={4} value={form.methodology} onChange={onChange} />
        <div className="form__row">
          <div>
            <label htmlFor="timeline">Timeline</label>
            <input id="timeline" name="timeline" placeholder="e.g. 6 months" value={form.timeline} onChange={onChange} />
          </div>
          <div>
            <label htmlFor="budget">Budget needed (INR)</label>
            <input id="budget" name="budget" type="number" min="0" value={form.budget} onChange={onChange} />
          </div>
        </div>

        <button className="button" type="submit" disabled={busy}>{busy ? 'Submitting...' : 'Submit proposal'}</button>
      </form>
    </>
  );
}
