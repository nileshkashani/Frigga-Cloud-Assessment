import { useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import api, { messageFor } from '../../services/api';
import { Field } from '../ui';
import { categories, emptyForm } from '../../constants/expenses';

export function ExpenseDialog({ initial, currency, onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: initial
      ? {
          ...initial,
          amount: (initial.amountMinor / 100).toFixed(2),
          billingDate: new Date(initial.billingDate).toISOString().slice(0, 10),
        }
      : { ...emptyForm, currency },
  });
  const submit = async (values) => {
    setBusy(true);
    try {
      if (initial) await api.patch(`/expenses/${initial._id}`, values);
      else await api.post('/expenses', values);
      toast.success(initial ? 'Expense updated' : 'Expense added');
      onSaved();
    } catch (error) {
      toast.error(messageFor(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div
      className="modal-overlay"
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-dialog-title"
        className="modal-card"
        onSubmit={handleSubmit(submit)}
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow">BILLING RECORD</span>
            <h2 id="expense-dialog-title">{initial ? 'Edit expense' : 'Add an expense'}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="form-grid">
          <Field
            label="Service or resource"
            error={errors.serviceName?.message}
            className="span-two"
          >
            <input
              placeholder="e.g. EC2 compute"
              {...register('serviceName', {
                required: 'Service is required',
                maxLength: { value: 120, message: 'Maximum 120 characters' },
              })}
            />
          </Field>
          <Field label="Provider">
            <select {...register('provider')}>
              {['AWS', 'Azure', 'GCP', 'Other'].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </Field>
          <Field label="Category">
            <select {...register('category')}>
              {categories.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </Field>
          <Field label="Amount" error={errors.amount?.message}>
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
              {['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </Field>
          <Field label="Billing date">
            <input type="date" {...register('billingDate', { required: true })} />
          </Field>
          <Field label="Environment">
            <select {...register('environment')}>
              {['Development', 'Staging', 'Production'].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </Field>
          <Field label="Project (optional)" className="span-two">
            <input {...register('projectName')} />
          </Field>
          <Field label="Description (optional)" className="span-two">
            <input {...register('description')} />
          </Field>
        </div>
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary" disabled={busy}>
            {busy ? 'Saving…' : initial ? 'Save changes' : 'Add expense'}
          </button>
        </div>
      </form>
    </div>
  );
}
