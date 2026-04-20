import { useState } from 'react';
import api from '../../api/client';

const initial = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

export default function ManagerPasswordPage() {
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');

    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setBusy(true);
    try {
      const { data } = await api.post('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setMessage(data?.message || 'Password changed successfully.');
      setForm(initial);
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to change password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="stack-lg">
      <h2>Reset Password</h2>
      <form className="form-grid" onSubmit={onSubmit}>
        <input
          type="password"
          placeholder="Current Password"
          value={form.currentPassword}
          onChange={(e) => setForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
          required
        />
        <input
          type="password"
          placeholder="New Password"
          minLength={6}
          value={form.newPassword}
          onChange={(e) => setForm((prev) => ({ ...prev, newPassword: e.target.value }))}
          required
        />
        <input
          type="password"
          placeholder="Confirm New Password"
          minLength={6}
          value={form.confirmPassword}
          onChange={(e) => setForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
          required
        />
        {message ? <p className="success-chip">{message}</p> : null}
        {error ? <p className="error-text">{error}</p> : null}
        <button className="btn full" type="submit" disabled={busy}>
          {busy ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </section>
  );
}
