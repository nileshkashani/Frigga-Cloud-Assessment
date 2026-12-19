import { useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import api, { messageFor } from '../../services/api';
import { Field } from '../ui';
import { categories } from '../../constants/expenses';

export function BudgetDialog({ period, currency, onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { period, scope: 'Overall', amount: '', currency, warningThresholds: [80, 100] },
  });
  const submit = async (values) => {
    setBusy(true);
    try {
      await api.post('/budgets', values);
      toast.success('Budget created');
      onSaved();
    } catch (error) {
      toast.error(messageFor(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="modal-overlay" onKeyDown={(event) => event.key === 'Escape' && onClose()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="budget-dialog-title"
        className="modal-card compact-modal"
        onSubmit={handleSubmit(submit)}
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow">MONTHLY LIMIT</span>
            <h2 id="budget-dialog-title">Create a budget</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="form-grid">
          <Field label="Period">
            <input type="month" {...register('period', { required: true })} />
          </Field>
          <Field label="Scope">
            <select {...register('scope')}>
              <option>Overall</option>
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </Field>
          <Field label="Budget amount" error={errors.amount?.message}>
            <input
              type="number"
              step="0.01"
              min="0.01"
              {...register('amount', {
                required: 'Amount is required',
                valueAsNumber: true,
                min: { value: 0.01, message: 'Enter a positive amount' },
              })}
            />
          </Field>
          <Field label="Currency">
            <select {...register('currency')}>
              {['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary" disabled={busy}>
            {busy ? 'Saving…' : 'Create budget'}
          </button>
        </div>
      </form>
    </div>
  );
}
