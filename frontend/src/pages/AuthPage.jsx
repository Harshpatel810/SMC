import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const initialState = {
  fullName: '',
  email: '',
  password: '',
  phone: '',
};

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(initialState);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    const payload = {
      ...form,
      fullName: (form.fullName || '').trim(),
      email: (form.email || '').trim().toLowerCase(),
      phone: (form.phone || '').trim(),
    };

    try {
      if (mode === 'login') {
        await login({ email: payload.email, password: form.password });
      } else {
        await signup(payload);
      }
      navigate('/');
    } catch (apiError) {
      const status = apiError?.response?.status;
      const apiMessage = apiError?.response?.data?.message;

      if (!apiError?.response) {
        setError('Backend is not reachable. Start backend server and try again.');
      } else if (status === 401) {
        setError('Invalid email or password.');
      } else if (status === 403) {
        setError(apiMessage || 'You are not allowed to perform this action.');
      } else if (status === 409) {
        setError(apiMessage || 'Email already registered. Try login instead.');
      } else if (status === 400) {
        setError(apiMessage || 'Please check your input fields.');
      } else {
        setError(apiMessage || 'Request failed. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <section className="auth-card">
        <h1>Society Management System</h1>
        <p className="muted">Mobile-first platform for members, managers, and admins.</p>

        <div className="mode-switch">
          <button className={`btn ${mode === 'login' ? '' : 'ghost'}`} onClick={() => setMode('login')}>
            Login
          </button>
          <button className={`btn ${mode === 'signup' ? '' : 'ghost'}`} onClick={() => setMode('signup')}>
            Sign Up
          </button>
        </div>

        <form onSubmit={onSubmit} className="stack-md">
          {mode === 'signup' ? (
            <>
              <input name="fullName" placeholder="Full Name" value={form.fullName} onChange={onChange} required />
              <input name="phone" placeholder="Phone" value={form.phone} onChange={onChange} />
            </>
          ) : null}

          <input type="email" name="email" placeholder="Email" value={form.email} onChange={onChange} required />
          <input type="password" name="password" placeholder="Password" value={form.password} onChange={onChange} required />

          {error ? <p className="error-text">{error}</p> : null}

          <button disabled={busy} className="btn full" type="submit">
            {busy ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create Account'}
          </button>
        </form>
      </section>
    </div>
  );
}
