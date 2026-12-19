import { useState } from 'react';
import { FileUp } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { messageFor } from '../services/api';
import { useLoad } from '../hooks/useLoad';
import { Empty, LoadState, PageHeading, PanelTitle } from '../components/ui';

export function Imports() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const { data, loading, error, reload } = useLoad(`/imports?refresh=${refresh}`);
  const upload = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const csv = await file.text();
      const { data: result } = await api.post('/imports/preview', { filename: file.name, csv });
      setPreview(result);
      toast.success('CSV validated. Review the rows before importing.');
    } catch (failure) {
      toast.error(messageFor(failure));
    } finally {
      setBusy(false);
    }
  };
  const confirm = async () => {
    setBusy(true);
    try {
      const { data: result } = await api.post('/imports/confirm', { importId: preview.importId });
      toast.success(
        `${result.imported} imported · ${result.duplicates} duplicates · ${result.rejected} rejected`,
      );
      setPreview(null);
      setFile(null);
      setRefresh((v) => v + 1);
    } catch (failure) {
      toast.error(messageFor(failure));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="BILLING DATA"
        title="Import a CSV"
        description="Bring your existing billing exports into one clear view."
      />
      <section className="panel import-panel">
        <div className="upload-icon">
          <FileUp size={21} />
        </div>
        <h2>Upload billing records</h2>
        <p>Choose a CSV file to validate and preview before it is saved.</p>
        <label className="file-picker">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => {
              setFile(event.target.files?.[0] || null);
              setPreview(null);
            }}
          />
          <span>{file ? file.name : 'Choose a CSV file'}</span>
          <small>{file ? `${(file.size / 1024).toFixed(1)} KB` : 'Maximum file size 1 MB'}</small>
        </label>
        <button className="button primary" disabled={!file || busy} onClick={upload}>
          {busy ? 'Validating…' : 'Validate and preview'}
        </button>
        <div className="csv-help">
          <strong>Required columns</strong>
          <code>provider, serviceName, category, amount, currency, billingDate, environment</code>
          <span>
            Optional: projectName, resourceId, description. Dates use YYYY-MM-DD. Rows are imported
            independently; duplicate rows are skipped.
          </span>
          <a href="/sample-billing.csv" download>
            Download sample CSV <span>↓</span>
          </a>
        </div>
      </section>
      {preview && (
        <section className="panel preview-panel">
          <PanelTitle
            title="Import preview"
            subtitle={`${preview.validRows} valid · ${preview.rejectedRows} rejected · ${preview.totalRows} total rows`}
          />
          <div className="preview-rows">
            {preview.rows.map((row) => (
              <div className={`preview-row ${row.valid ? '' : 'invalid'}`} key={row.rowNumber}>
                <span className="status-dot" />
                <span>Row {row.rowNumber}</span>
                <strong>{row.valid ? 'Ready to import' : row.error}</strong>
              </div>
            ))}
          </div>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setPreview(null)}>
              Cancel
            </button>
            <button
              className="button primary"
              disabled={busy || !preview.validRows}
              onClick={confirm}
            >
              {busy ? 'Importing…' : `Import ${preview.validRows} valid rows`}
            </button>
          </div>
        </section>
      )}
      <section className="imports-history">
        <PanelTitle title="Import history" subtitle="Your recent billing uploads" />
        <LoadState loading={loading} error={error} onRetry={reload}>
          <div className="panel table-panel">
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>File</th>
                    <th>Status</th>
                    <th>Rows</th>
                    <th>Imported</th>
                    <th>Duplicates</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.imports.map((job) => (
                    <tr key={job._id}>
                      <td>{job.filename}</td>
                      <td>
                        <span className={`category-badge ${job.status}`}>{job.status}</span>
                      </td>
                      <td>{job.totalRows}</td>
                      <td>{job.successfulRows}</td>
                      <td>{job.duplicateRows}</td>
                      <td>{new Date(job.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!data?.imports.length && (
                <Empty text="Your completed import history will appear here." />
              )}
            </div>
          </div>
        </LoadState>
      </section>
    </>
  );
}
