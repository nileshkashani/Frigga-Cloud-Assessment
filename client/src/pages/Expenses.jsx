import { useState } from 'react';
import { Plus, Search, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { messageFor } from '../services/api';
import { money } from '../utils/format';
import { useLoad } from '../hooks/useLoad';
import { Empty, LoadState, PageHeading } from '../components/ui';
import { ExpenseDialog } from '../components/expenses/ExpenseDialog';
import { categories } from '../constants/expenses';

export function Expenses({ user }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [provider, setProvider] = useState('');
  const [environment, setEnvironment] = useState('');
  const [sort, setSort] = useState('billingDate');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [dialog, setDialog] = useState(false);
  const [editing, setEditing] = useState(null);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const params = new URLSearchParams({
    page,
    limit: 10,
    ...(query ? { search: query } : {}),
    ...(category ? { category } : {}),
    ...(provider ? { provider } : {}),
    ...(environment ? { environment } : {}),
    ...(sort ? { sort } : {}),
    ...(start ? { start } : {}),
    ...(end ? { end } : {}),
  });
  const { data, loading, error, reload } = useLoad(`/expenses?${params.toString()}&r=${refresh}`);
  const openEdit = (item) => {
    setEditing(item);
    setDialog(true);
  };
  const remove = async (item) => {
    if (!window.confirm(`Delete ${item.serviceName}? This action cannot be undone.`)) return;
    try {
      await api.delete(`/expenses/${item._id}`);
      toast.success('Expense deleted');
      setRefresh((v) => v + 1);
    } catch (failure) {
      toast.error(messageFor(failure));
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="COST RECORDS"
        title="Expenses"
        description="Review and manage your cloud billing records."
      >
        <button
          className="button primary"
          onClick={() => {
            setEditing(null);
            setDialog(true);
          }}
        >
          <Plus size={16} /> Add expense
        </button>
      </PageHeading>
      <div className="filter-row">
        <label className="search-field">
          <Search size={16} />
          <input
            placeholder="Search services…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <label className="filter-select">
          <SlidersHorizontal size={15} />
          <select
            aria-label="Filter category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="filter-select">
          <select
            aria-label="Filter provider"
            value={provider}
            onChange={(event) => setProvider(event.target.value)}
          >
            <option value="">All providers</option>
            {['AWS', 'Azure', 'GCP', 'Other'].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="filter-select">
          <select
            aria-label="Filter environment"
            value={environment}
            onChange={(event) => setEnvironment(event.target.value)}
          >
            <option value="">All environments</option>
            {['Development', 'Staging', 'Production'].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="filter-select">
          <select
            aria-label="Sort expenses"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="billingDate">Newest first</option>
            <option value="amountMinor">Amount</option>
            <option value="serviceName">Service</option>
          </select>
        </label>
        <label className="filter-date">
          From{' '}
          <input
            aria-label="Start date"
            type="date"
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
        </label>
        <label className="filter-date">
          To{' '}
          <input
            aria-label="End date"
            type="date"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
          />
        </label>
        <span className="result-count">{data?.total ?? '—'} records</span>
      </div>
      <LoadState loading={loading} error={error} onRetry={reload}>
        <div className="panel table-panel">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Provider</th>
                  <th>Category</th>
                  <th>Environment</th>
                  <th>Billing date</th>
                  <th className="align-right">Amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data?.items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.serviceName}</strong>
                      {item.projectName && (
                        <small className="table-secondary">{item.projectName}</small>
                      )}
                    </td>
                    <td>{item.provider}</td>
                    <td>
                      <span className="category-badge">{item.category}</span>
                    </td>
                    <td>{item.environment}</td>
                    <td>
                      {new Date(item.billingDate).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        timeZone: 'UTC',
                      })}
                    </td>
                    <td className="align-right amount-cell">
                      {money(item.amountMinor, item.currency)}
                    </td>
                    <td className="row-actions">
                      <button className="text-button" onClick={() => openEdit(item)}>
                        Edit
                      </button>
                      <button className="text-button danger-text" onClick={() => remove(item)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data?.items.length === 0 && <Empty text="No expense records match these filters." />}
          </div>
          <div className="pagination">
            <span>
              Page {data?.page || page} of {Math.max(1, data?.pages || 1)}
            </span>
            <div>
              <button
                className="button small secondary"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <button
                className="button small secondary"
                disabled={page >= (data?.pages || 1)}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </LoadState>
      {dialog && (
        <ExpenseDialog
          initial={editing}
          currency={user.defaultCurrency}
          onClose={() => setDialog(false)}
          onSaved={() => {
            setDialog(false);
            setRefresh((v) => v + 1);
          }}
        />
      )}
    </>
  );
}
