import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function ManagerWingsPage() {
  const [societies, setSocieties] = useState([]);
  const [selectedSocietyId, setSelectedSocietyId] = useState('');
  const [availableWings, setAvailableWings] = useState([]);
  const [selectedWings, setSelectedWings] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadSocieties = async () => {
    const { data } = await api.get('/societies');
    setSocieties(data || []);
    if ((data || []).length > 0 && !selectedSocietyId) {
      setSelectedSocietyId(data[0]._id);
    }
  };

  const loadWingOptions = async (societyId) => {
    if (!societyId) {
      setAvailableWings([]);
      setSelectedWings([]);
      return;
    }
    const { data } = await api.get(`/societies/${societyId}/wing-options`);
    setAvailableWings(data.availableWings || []);
    setSelectedWings(data.currentWings || []);
  };

  useEffect(() => {
    loadSocieties();
  }, []);

  useEffect(() => {
    if (selectedSocietyId) {
      loadWingOptions(selectedSocietyId);
    }
  }, [selectedSocietyId]);

  const toggleWing = (wing) => {
    setSelectedWings((prev) => (prev.includes(wing) ? prev.filter((item) => item !== wing) : [...prev, wing]));
  };

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    setBusy(true);
    try {
      await api.put(`/societies/${selectedSocietyId}/wings`, { wings: selectedWings });
      setMessage('Wing assignment saved successfully.');
      await loadWingOptions(selectedSocietyId);
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Failed to save wing assignment.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="stack-lg">
      <h2>Manage Wings</h2>
      <p className="muted">Select the wings you manage. Wings already assigned to other managers are not shown.</p>

      <form className="panel stack-md" onSubmit={submit}>
        <select value={selectedSocietyId} onChange={(event) => setSelectedSocietyId(event.target.value)} required>
          <option value="">Select Society</option>
          {societies.map((society) => (
            <option key={society._id} value={society._id}>
              {society.name}
            </option>
          ))}
        </select>

        <div className="chip-wrap">
          {availableWings.map((wing) => (
            <button
              key={wing}
              type="button"
              className={`btn ${selectedWings.includes(wing) ? '' : 'ghost'}`}
              onClick={() => toggleWing(wing)}
            >
              Wing {wing}
            </button>
          ))}
        </div>

        {message ? <p className="success-chip">{message}</p> : null}
        {error ? <p className="error-text">{error}</p> : null}

        <button className="btn full" type="submit" disabled={busy || selectedWings.length === 0 || !selectedSocietyId}>
          {busy ? 'Saving...' : 'Save Wings'}
        </button>
      </form>
    </section>
  );
}
