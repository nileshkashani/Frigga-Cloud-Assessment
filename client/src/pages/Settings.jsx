import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { messageFor } from '../services/api';
import { Field, PageHeading, PanelTitle } from '../components/ui';

export function SettingsPage({ user, onUser }) {
  const [name, setName] = useState(user.name);
  const [currency, setCurrency] = useState(user.defaultCurrency);
  const [busy, setBusy] = useState(false);
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.patch('/settings', { name, defaultCurrency: currency });
      onUser({ ...user, ...data.settings });
      toast.success('Settings saved');
    } catch (error) {
      toast.error(messageFor(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="PREFERENCES"
        title="Settings"
        description="Manage your profile and display preferences."
      />
      <form className="panel settings-panel" onSubmit={save}>
        <PanelTitle title="Profile" subtitle="Your CloudCost account details" />
        <div className="settings-fields">
          <Field label="Display name">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={80}
              required
            />
          </Field>
          <Field label="Account email">
            <input value={user.email} disabled />
            <small className="help-text">Email changes are not supported yet.</small>
          </Field>
          <Field label="Default currency">
            <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
              {['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="settings-actions">
          <span>Default currency is used for dashboard totals and new expense forms.</span>
          <button className="button primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </>
  );
}
