import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const WINGS = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index));

const initialState = {
  signupRole: 'user',
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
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
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotBusy, setForgotBusy] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tokenFromUrl = params.get('token');
    if (tokenFromUrl) {
      setResetToken(tokenFromUrl);
      setShowForgot(true);
    }
  }, [location.search]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const isValidEmail = (value) => /\S+@\S+\.\S+/.test(value);

  const validateForm = (payload) => {
    const errors = {};

    if (!payload.email || !isValidEmail(payload.email)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!form.password || form.password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    if (mode === 'signup') {
      if (!payload.firstName) errors.firstName = 'First name is required.';
      if (!payload.lastName) errors.lastName = 'Last name is required.';
      if (form.password !== form.confirmPassword) {
        errors.confirmPassword = 'Passwords do not match.';
      }
      if (!payload.societyCode) errors.societyCode = 'Society code is required.';
      if (payload.signupRole === 'user') {
        if (!payload.phone) errors.phone = 'Phone number is required.';
        if (!payload.wing) errors.wing = 'Wing is required.';
      }
      if (payload.signupRole === 'manager' && !payload.managerSignupId) {
        errors.managerSignupId = 'Manager ID is required.';
      }
    }

    return errors;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    setFieldErrors({});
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

    const errors = validateForm(payload);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setBusy(false);
      return;
    }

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

  const handleForgotRequest = async () => {
    setForgotMessage('');
    setForgotError('');

    if (resetToken) {
      return;
    }

    const normalizedEmail = String(form.email || '').trim().toLowerCase();
    if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
      setForgotError('Enter your account email in the login form first.');
      return;
    }

    setForgotBusy(true);

    try {
      const { data } = await api.post('/auth/forgot-password', {
        email: normalizedEmail,
      });
      setForgotMessage(data?.message || 'Reset token issued.');
      if (data?.resetToken) {
        setResetToken(data.resetToken);
      }
    } catch (apiError) {
      setForgotError(apiError?.response?.data?.message || 'Unable to request reset token.');
    } finally {
      setForgotBusy(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    setForgotMessage('');
    setForgotError('');

    if (!resetToken) {
      setForgotError('Reset token is missing. Please request a new reset token.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setForgotError('New password and confirm password do not match.');
      return;
    }

    setForgotBusy(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        token: String(resetToken || '').trim(),
        newPassword,
      });
      setForgotMessage(data?.message || 'Password reset successfully.');
      setResetToken('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (apiError) {
      setForgotError(apiError?.response?.data?.message || 'Unable to reset password.');
    } finally {
      setForgotBusy(false);
    }
  };

  return (
    <div className="auth-premium">
      <div className="auth-shell">
        <section className="auth-intro">
          <div className="auth-brand">
            <span className="auth-logo">SM</span>
            <div>
              <p className="auth-brand-title">SocietyMS</p>
              <p className="auth-brand-tag">Premium society operations</p>
            </div>
          </div>
          <h1>Premium access for modern societies.</h1>
          <p className="auth-lead">Secure sign-ins, approvals, and audits designed for high-trust communities.</p>
          <div className="auth-highlights">
            <div className="auth-highlight">
              <span>Role-aware onboarding</span>
              <p>Users and managers onboard with verified approvals.</p>
            </div>
            <div className="auth-highlight">
              <span>Managed access controls</span>
              <p>Society codes, wing assignments, and audit-ready logs.</p>
            </div>
            <div className="auth-highlight">
              <span>Secure recovery</span>
              <p>Password resets with time-boxed tokens.</p>
            </div>
          </div>
          <div className="auth-metrics">
            <div className="auth-metric">
              <span className="auth-metric-value">99.9%</span>
              <span className="auth-metric-label">Uptime</span>
            </div>
            <div className="auth-metric">
              <span className="auth-metric-value">24/7</span>
              <span className="auth-metric-label">Monitoring</span>
            </div>
            <div className="auth-metric">
              <span className="auth-metric-value">SOC</span>
              <span className="auth-metric-label">Ready</span>
            </div>
          </div>
          <div className="auth-trust">
            <span className="auth-trust-dot" />
            Trusted by premium communities worldwide
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-panel-header">
            <p className="eyebrow">Secure portal</p>
            <h2>{mode === 'login' ? 'Sign in' : 'Create account'}</h2>
            <p className="muted">Use your society code and role-specific credentials.</p>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => { setMode('login'); setShowForgot(false); }}
            >
              Sign in
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => { setMode('signup'); setShowForgot(false); }}
            >
              Create account
            </button>
          </div>

          <form onSubmit={onSubmit} className="auth-form">
            {mode === 'signup' ? (
              <>
                <div className="field-group">
                  <select name="signupRole" value={form.signupRole} onChange={onChange} required>
                    <option value="user">Sign up as User</option>
                    <option value="manager">Sign up as Manager</option>
                  </select>
                </div>
                <div className="field-group">
                  <input name="firstName" placeholder="First Name" value={form.firstName} onChange={onChange} required />
                  {fieldErrors.firstName ? <p className="field-error">{fieldErrors.firstName}</p> : null}
                </div>
                <div className="field-group">
                  <input name="lastName" placeholder="Last Name" value={form.lastName} onChange={onChange} required />
                  {fieldErrors.lastName ? <p className="field-error">{fieldErrors.lastName}</p> : null}
                </div>
                <div className="field-group">
                  <input name="phone" placeholder="Phone Number" value={form.phone} onChange={onChange} required={form.signupRole === 'user'} />
                  {fieldErrors.phone ? <p className="field-error">{fieldErrors.phone}</p> : null}
                </div>
                <div className="field-group">
                  <input name="societyCode" placeholder="Society Code" value={form.societyCode} onChange={onChange} required />
                  {fieldErrors.societyCode ? <p className="field-error">{fieldErrors.societyCode}</p> : null}
                </div>
                {form.signupRole === 'user' ? (
                  <div className="field-group">
                    <select name="wing" value={form.wing} onChange={onChange} required>
                      {WINGS.map((wing) => (
                        <option key={wing} value={wing}>Wing {wing}</option>
                      ))}
                    </select>
                    {fieldErrors.wing ? <p className="field-error">{fieldErrors.wing}</p> : null}
                  </div>
                ) : (
                  <div className="field-group">
                    <input
                      name="managerSignupId"
                      placeholder="Manager ID"
                      value={form.managerSignupId}
                      onChange={onChange}
                      required
                    />
                    {fieldErrors.managerSignupId ? <p className="field-error">{fieldErrors.managerSignupId}</p> : null}
                  </div>
                )}
              </>
            ) : null}

            <div className="field-group">
              <input type="email" name="email" placeholder="Email" value={form.email} onChange={onChange} required />
              {fieldErrors.email ? <p className="field-error">{fieldErrors.email}</p> : null}
            </div>
            <div className="field-group">
              <div className="input-row">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Password"
                  value={form.password}
                  onChange={onChange}
                  required
                />
                <button type="button" className="ghost-pill" onClick={() => setShowPassword((prev) => !prev)}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {fieldErrors.password ? <p className="field-error">{fieldErrors.password}</p> : null}
            </div>

            {mode === 'signup' ? (
              <div className="field-group">
                <div className="input-row">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    placeholder="Confirm Password"
                    value={form.confirmPassword}
                    onChange={onChange}
                    required
                  />
                  <button type="button" className="ghost-pill" onClick={() => setShowConfirmPassword((prev) => !prev)}>
                    {showConfirmPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {fieldErrors.confirmPassword ? <p className="field-error">{fieldErrors.confirmPassword}</p> : null}
              </div>
            ) : null}

            {success ? <p className="success-chip">{success}</p> : null}
            {error ? <p className="error-text">{error}</p> : null}

            <button disabled={busy} className="btn full" type="submit">
              {busy ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create Account'}
            </button>
          </form>

          {mode === 'login' ? (
            <div className="auth-links">
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  const next = !showForgot;
                  setShowForgot(next);
                  if (next) {
                    handleForgotRequest();
                  }
                }}
              >
                Forgot password?
              </button>
            </div>
          ) : null}

          {showForgot ? (
            <section className="auth-reset">
              <div className="auth-reset-header">
                <h3>Reset Password</h3>
                <p className="muted">Create a new password for your account.</p>
              </div>
              <form className="auth-form" onSubmit={handleResetPassword}>
                <div className="input-row">
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    placeholder="New Password"
                    minLength={6}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    required
                  />
                  <button type="button" className="ghost-pill" onClick={() => setShowResetPassword((prev) => !prev)}>
                    {showResetPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <div className="input-row">
                  <input
                    type={showResetConfirm ? 'text' : 'password'}
                    placeholder="Confirm New Password"
                    minLength={6}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                  />
                  <button type="button" className="ghost-pill" onClick={() => setShowResetConfirm((prev) => !prev)}>
                    {showResetConfirm ? 'Hide' : 'Show'}
                  </button>
                </div>
                <button className="btn full" type="submit" disabled={forgotBusy}>
                  {forgotBusy ? 'Updating...' : 'Reset Password'}
                </button>
              </form>

              {forgotMessage ? <p className="success-chip">{forgotMessage}</p> : null}
              {forgotError ? <p className="error-text">{forgotError}</p> : null}
            </section>
          ) : null}
        </section>
      </div>
    </div>
  );
}
