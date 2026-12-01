import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../../components/AuthShell';
import { useAuth } from '../../context/AuthContext';

const ROLES = [
  { value: 'citizen', label: 'Citizen or community group', hint: 'Report problems in your area' },
  { value: 'university', label: 'University (student or faculty)', hint: 'Build solutions for real problems' },
  { value: 'industry', label: 'Industry, startup, MSME or CSR', hint: 'Offer mentorship, funding or testing' },
  { value: 'government', label: 'Government department, PRI or ULB', hint: 'Verify and follow problems' },
];

const DISTRICTS = [
  'Bokaro', 'Chatra', 'Deoghar', 'Dhanbad', 'Dumka', 'East Singhbhum', 'Garhwa', 'Giridih',
  'Godda', 'Gumla', 'Hazaribagh', 'Jamtara', 'Khunti', 'Koderma', 'Latehar', 'Lohardaga',
  'Pakur', 'Palamu', 'Ramgarh', 'Ranchi', 'Sahibganj', 'Seraikela Kharsawan', 'Simdega',
  'West Singhbhum',
];

export default function Signup() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '', email: '', password: '', confirm: '',
    role: 'citizen', organization: '', district: '', expertise: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const selectedRole = ROLES.find((r) => r.value === form.role);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirm) return setError('The two passwords do not match.');

    setBusy(true);
    try {
      const { confirm, expertise, ...payload } = form; // do not send confirm to the server
      payload.expertise = form.role === 'university' ? expertise.split(',').map((x) => x.trim()).filter(Boolean) : [];
      await register(payload);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reach the server. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Pick the role that matches how you will use the portal."
      footer={
        <>
          Already registered? <Link to="/login">Log in</Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="form" noValidate>
        {error && (
          <p className="form__error" role="alert">
            {error}
          </p>
        )}

        <label htmlFor="name">Full name</label>
        <input id="name" name="name" autoComplete="name" value={form.name} onChange={onChange} required />

        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={onChange} required />

        <label htmlFor="role">I am joining as</label>
        <select id="role" name="role" value={form.role} onChange={onChange}>
          {ROLES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
        <p className="form__hint">{selectedRole.hint}</p>

        {form.role !== 'citizen' && (
          <>
            <label htmlFor="organization">Organization name</label>
            <input id="organization" name="organization" value={form.organization} onChange={onChange} />
          </>
        )}

        {form.role === 'university' && (
          <>
            <label htmlFor="expertise">Areas of expertise (comma separated)</label>
            <input id="expertise" name="expertise" placeholder="Agriculture, Water & Sanitation, Health" value={form.expertise} onChange={onChange} />
            <p className="form__hint">Used to match challenges to your university. Examples: Agriculture, Health, Education, Energy, Environment.</p>
          </>
        )}

        <label htmlFor="district">District</label>
        <input id="district" name="district" list="districts" value={form.district} onChange={onChange} />
        <datalist id="districts">
          {DISTRICTS.map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>

        <div className="form__row">
          <div>
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={onChange} required />
          </div>
          <div>
            <label htmlFor="confirm">Confirm password</label>
            <input id="confirm" name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={onChange} required />
          </div>
        </div>
        <p className="form__hint">At least 8 characters.</p>

        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Creating account...' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
