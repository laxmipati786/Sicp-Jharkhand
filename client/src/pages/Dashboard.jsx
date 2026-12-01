import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Link } from 'react-router-dom';
import api, { errorText } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { label } from '../constants';

const COLORS = ['#059669', '#0f172a', '#f59e0b', '#64748b', '#0ea5e9', '#b91c1c', '#7c3aed', '#94a3b8'];
const PROPOSAL_ROLES = ['university', 'admin', 'government'];
const OPEN_STATUSES = ['submitted', 'validated', 'assigned', 'in_progress'];

const ROLE_CONTENT = {
  citizen: {
    eyebrow: 'Community workspace',
    title: 'Turn local challenges into shared progress.',
    description: 'Bring an issue in your community to the people and institutions who can help solve it.',
    action: 'Share a community problem',
    to: '/problems/new',
    prompts: ['Describe what is happening', 'Add your district', 'Follow the response'],
  },
  university: {
    eyebrow: 'Academic workspace',
    title: 'Put research and student talent to work.',
    description: 'Explore assigned challenges, build a multidisciplinary team and propose a practical solution.',
    action: 'Explore assigned challenges',
    to: '/problems',
    prompts: ['Review matched challenges', 'Form a project team', 'Track proposal progress'],
  },
  industry: {
    eyebrow: 'Industry workspace',
    title: 'Turn expertise into measurable impact.',
    description: 'Find active initiatives where your organization can contribute mentorship, testing or support.',
    action: 'Explore projects',
    to: '/projects',
    prompts: ['Browse active projects', 'Find a support opportunity', 'Track your contributions'],
  },
  government: {
    eyebrow: 'Government workspace',
    title: 'Coordinate local needs with delivery partners.',
    description: 'Review community challenges, proposals and project progress across Jharkhand.',
    action: 'Review community problems',
    to: '/problems',
    prompts: ['Review district needs', 'Assess submitted proposals', 'Follow delivery milestones'],
  },
  admin: {
    eyebrow: 'Portal administration',
    title: 'Keep collaboration moving from insight to impact.',
    description: 'Monitor community needs, proposals and partner activity across the portal.',
    action: 'Review proposals',
    to: '/proposals',
    prompts: ['Monitor submissions', 'Coordinate institutions', 'Review project progress'],
  },
};

function Stat({ icon, value, text, detail }) {
  return (
    <article className="stat">
      <div className="stat__top">
        <span className="stat__icon" aria-hidden="true">{icon}</span>
        <span className="stat__label">{text}</span>
      </div>
      <div className="stat__value">{value}</div>
      <p className="stat__detail">{detail}</p>
    </article>
  );
}

function Chart({ title, description, data, horizontal }) {
  return (
    <section className="card chart-card">
      <div className="section-heading">
        <div>
          <h2>{title}</h2>
          <p className="muted">{description}</p>
        </div>
      </div>
      {data.length === 0 ? (
        <div className="empty-state empty-state--compact">
          <span className="empty-state__mark" aria-hidden="true">–</span>
          <strong>No data yet</strong>
          <span>New activity will appear here as challenges are submitted.</span>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={Math.max(220, horizontal ? data.length * 34 : 220)}>
          <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ left: horizontal ? 20 : 0, right: 12 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            {horizontal ? (
              <>
                <XAxis type="number" allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis type="category" dataKey="name" width={138} tick={{ fill: '#475569', fontSize: 12 }} />
              </>
            ) : (
              <>
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} />
              </>
            )}
            <Tooltip />
            <Bar dataKey="value" radius={[4, 4, 4, 4]}>
              {data.map((d, i) => (
                <Cell key={d.name} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [proposalCount, setProposalCount] = useState(null);
  const [proposalError, setProposalError] = useState('');

  useEffect(() => {
    api.get('/analytics/summary').then((r) => setData(r.data)).catch((e) => setError(errorText(e)));
  }, []);

  useEffect(() => {
    let active = true;
    if (!PROPOSAL_ROLES.includes(user.role)) {
      setProposalCount(null);
      setProposalError('');
      return () => { active = false; };
    }

    api.get('/proposals')
      .then((r) => active && setProposalCount(r.data.length))
      .catch((e) => active && setProposalError(errorText(e)));
    return () => { active = false; };
  }, [user.role]);

  if (error) return <p className="form__error">{error}</p>;
  if (!data) {
    return (
      <div className="dashboard-loading" aria-label="Loading dashboard">
        <div className="skeleton skeleton--title" />
        <div className="skeleton skeleton--copy" />
        <div className="stats">
          {Array.from({ length: 4 }, (_, i) => <div className="skeleton skeleton--stat" key={i} />)}
        </div>
        <div className="dashboard-charts">
          <div className="skeleton skeleton--panel" />
          <div className="skeleton skeleton--panel" />
        </div>
      </div>
    );
  }

  const ipTotal = data.ip.reduce((n, x) => n + x.value, 0);
  const partnerTotal = data.partners.reduce((n, x) => n + x.value, 0);
  const activeProblems = data.byStatus.reduce(
    (total, item) => total + (OPEN_STATUSES.includes(item.name) ? item.value : 0),
    0
  );
  const content = ROLE_CONTENT[user.role] || ROLE_CONTENT.citizen;
  const statusData = data.byStatus.map((item) => ({ ...item, name: label(item.name) }));
  const impactData = data.ip.map((item) => ({ ...item, name: label(item.name) }));
  const canViewProposals = PROPOSAL_ROLES.includes(user.role);

  return (
    <>
      <section className="action-banner">
        <div className="action-banner__content">
          <span className="eyebrow">{content.eyebrow}</span>
          <h1>{content.title}</h1>
          <p>{content.description}</p>
          <div className="action-banner__prompts" aria-label="Suggested next steps">
            {content.prompts.map((prompt) => <span className="prompt-chip" key={prompt}>{prompt}</span>)}
          </div>
          <Link className="button" to={content.to}>{content.action}<span aria-hidden="true"> →</span></Link>
        </div>
        <div className="action-banner__aside" aria-hidden="true">
          <span className="action-banner__orbit action-banner__orbit--outer" />
          <span className="action-banner__orbit action-banner__orbit--inner" />
          <span className="action-banner__spark">S</span>
        </div>
      </section>

      <div className="section-heading dashboard-section-heading">
        <div>
          <span className="eyebrow">Across Jharkhand</span>
          <h2>Impact at a glance</h2>
        </div>
        <span className="updated-note">Live portal overview</span>
      </div>

      <div className="stats">
        <Stat icon="01" value={activeProblems} text="Active problems" detail={`${data.solved} resolved across the portal`} />
        <Stat icon="02" value={data.projects.active} text="Ongoing projects" detail={`${data.projects.completed} completed initiatives`} />
        <Stat
          icon="03"
          value={canViewProposals ? proposalCount ?? '—' : '—'}
          text={user.role === 'university' ? 'My proposals' : 'Proposals'}
          detail={proposalError || (canViewProposals ? 'Submitted for review or delivery' : 'Available to academic and review roles')}
        />
        <Stat icon="04" value={partnerTotal} text="Collaborations & impact" detail={`${ipTotal} recorded innovation outcomes`} />
      </div>

      {proposalError && canViewProposals && <p className="form__error dashboard-inline-error" role="alert">{proposalError}</p>}

      <div className="dashboard-charts">
        <Chart title="Challenges by domain" description="Where communities are asking for support" data={data.byDomain} horizontal />
        <Chart title="District focus" description="Top districts by submitted challenges" data={data.byDistrict} horizontal />
        <Chart title="Problem pipeline" description="Current status of reported challenges" data={statusData} />
        <Chart title="Innovation outcomes" description="Ideas and solutions recorded by project teams" data={impactData} />
      </div>

      <section className="activity-panel card">
        <div>
          <span className="eyebrow">Next steps</span>
          <h2>Keep collaboration moving</h2>
          <p className="muted">Explore current work or follow the next stage of a community challenge.</p>
        </div>
        <div className="activity-panel__actions">
          <Link className="button button--ghost" to="/problems">Browse problems</Link>
          <Link className="button button--ghost" to="/projects">Explore projects</Link>
          {canViewProposals && <Link className="button button--ghost" to="/proposals">View proposals</Link>}
        </div>
      </section>
    </>
  );
}
