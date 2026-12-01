import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errorText } from '../../api/axios';
import { DISTRICTS } from '../../constants';

export default function ProblemNew() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', district: '', block: '', village: '', lat: '', lng: '' });
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const useMyLocation = () => {
    if (!navigator.geolocation) return setError('Your browser cannot share location.');
    navigator.geolocation.getCurrentPosition(
      (pos) => setForm((f) => ({ ...f, lat: pos.coords.latitude.toFixed(5), lng: pos.coords.longitude.toFixed(5) })),
      () => setError('Location permission was denied. You can still type the village and district.')
    );
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim() || form.description.trim().length < 20) {
      return setError('Add a title and describe the problem in at least 20 characters.');
    }
    const body = new FormData();
    Object.entries(form).forEach(([k, v]) => v && body.append(k, v));
    files.forEach((f) => body.append('attachments', f));

    setBusy(true);
    try {
      const res = await api.post('/problems', body);
      navigate(`/problems/${res.data._id}`);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>Submit a problem</h1>
      <p className="muted">Describe what is wrong, who it affects and where. Include numbers if you can, for example "about 200 families".</p>

      <form className="form card form--wide" onSubmit={onSubmit} noValidate>
        {error && <p className="form__error" role="alert">{error}</p>}

        <label htmlFor="title">Problem title</label>
        <input id="title" name="title" value={form.title} onChange={onChange} maxLength={120} required />

        <label htmlFor="description">What is happening?</label>
        <textarea id="description" name="description" rows={6} value={form.description} onChange={onChange} required />

        <div className="form__row">
          <div>
            <label htmlFor="district">District</label>
            <input id="district" name="district" list="d" value={form.district} onChange={onChange} />
            <datalist id="d">{DISTRICTS.map((d) => <option key={d} value={d} />)}</datalist>
          </div>
          <div>
            <label htmlFor="block">Block</label>
            <input id="block" name="block" value={form.block} onChange={onChange} />
          </div>
        </div>

        <label htmlFor="village">Village or ward</label>
        <input id="village" name="village" value={form.village} onChange={onChange} />

        <div className="row row--start">
          <button type="button" className="button button--ghost button--small" onClick={useMyLocation}>Use my current location</button>
          {form.lat && <span className="muted">Saved: {form.lat}, {form.lng}</span>}
        </div>

        <label htmlFor="files">Photos, videos or documents (up to 5, 15 MB each)</label>
        <input id="files" type="file" multiple accept="image/*,video/*,application/pdf" onChange={(e) => setFiles([...e.target.files].slice(0, 5))} />

        <button className="button" type="submit" disabled={busy}>{busy ? 'Submitting...' : 'Submit problem'}</button>
      </form>
    </>
  );
}
