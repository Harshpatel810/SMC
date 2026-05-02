import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const WINGS = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index));

const initialState = {
  signupRole: 'user',
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  phone: '',
  societyCode: '',
  wing: 'A',
  managerSignupId: '',
};

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(initialState);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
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
    setSuccess('');
    setBusy(true);
    const payload = {
      ...form,
      signupRole: (form.signupRole || 'user').trim().toLowerCase(),
      firstName: (form.firstName || '').trim(),
      lastName: (form.lastName || '').trim(),
      email: (form.email || '').trim().toLowerCase(),
      phone: (form.phone || '').trim(),
      societyCode: (form.societyCode || '').trim().toUpperCase(),
      wing: (form.wing || '').trim().toUpperCase(),
      managerSignupId: (form.managerSignupId || '').trim().toUpperCase(),
    };

    try {
      if (mode === 'login') {
        await login({ email: payload.email, password: form.password });
        navigate('/');
      } else {
        const result = await signup(payload);
        if (result?.token) {
          navigate('/');
        } else {
          setSuccess(result?.message || 'Signup submitted successfully. Please wait for approval.');
          setMode('login');
          setForm((prev) => ({ ...initialState, email: prev.email }));
        }
      }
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
      } else if (status === 404) {
        setError(apiMessage || 'Invalid society credentials provided.');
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
              <select name="signupRole" value={form.signupRole} onChange={onChange} required>
                <option value="user">Sign up as User</option>
                <option value="manager">Sign up as Manager</option>
              </select>
              <input name="firstName" placeholder="First Name" value={form.firstName} onChange={onChange} required />
              <input name="lastName" placeholder="Last Name" value={form.lastName} onChange={onChange} required />
              <input name="phone" placeholder="Phone Number" value={form.phone} onChange={onChange} required={form.signupRole === 'user'} />
              <input name="societyCode" placeholder="Society Code" value={form.societyCode} onChange={onChange} required />
              {form.signupRole === 'user' ? (
                <select name="wing" value={form.wing} onChange={onChange} required>
                  {WINGS.map((wing) => (
                    <option key={wing} value={wing}>Wing {wing}</option>
                  ))}
                </select>
              ) : (
                <input
                  name="managerSignupId"
                  placeholder="Manager ID"
                  value={form.managerSignupId}
                  onChange={onChange}
                  required
                />
              )}
            </>
          ) : null}

          <input type="email" name="email" placeholder="Email" value={form.email} onChange={onChange} required />
          <input type="password" name="password" placeholder="Password" value={form.password} onChange={onChange} required />

          {success ? <p className="success-chip">{success}</p> : null}
          {error ? <p className="error-text">{error}</p> : null}

          <button disabled={busy} className="btn full" type="submit">
            {busy ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create Account'}
          </button>
        </form>
      </section>
    </div>
  );
}
