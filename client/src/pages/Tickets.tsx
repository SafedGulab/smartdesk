import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  api,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from '../api';

interface ListResponse {
  items: Ticket[];
  total: number;
  page: number;
  pageSize: number;
}

const STATUSES: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const PRIORITIES: TicketPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export default function Tickets() {
  const [data, setData] = useState<ListResponse | null>(null);
  const [status, setStatus] = useState<TicketStatus | ''>('');
  const [priority, setPriority] = useState<TicketPriority | ''>('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (priority) params.set('priority', priority);
    if (q) params.set('q', q);
    params.set('page', String(page));
    setLoading(true);
    api<ListResponse>(`/tickets?${params}`)
      .then(setData)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [status, priority, q, page]);

  return (
    <div className="container">
      <div className="card">
        <div className="row" style={{ marginBottom: '1rem' }}>
          <input
            placeholder="Search title or description"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            style={{ maxWidth: 260 }}
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as TicketStatus | '');
              setPage(1);
            }}
            style={{ maxWidth: 160 }}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value as TicketPriority | '');
              setPage(1);
            }}
            style={{ maxWidth: 160 }}
          >
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <div className="spacer" style={{ flex: 1 }} />
          <Link className="btn primary" to="/tickets/new">
            + New ticket
          </Link>
        </div>

        {error && <div className="error">{error}</div>}

        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Assignee</th>
              <th>Created</th>
              <th>Comments</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((t) => (
              <tr key={t.id}>
                <td>
                  <Link to={`/tickets/${t.id}`}>{t.title}</Link>
                  <div className="muted">by {t.creator.name}</div>
                </td>
                <td>
                  <span className={`badge ${t.status}`}>{t.status}</span>
                </td>
                <td>
                  <span className={`badge ${t.priority}`}>{t.priority}</span>
                </td>
                <td>{t.assignee ? t.assignee.name : <span className="muted">—</span>}</td>
                <td className="muted">
                  {new Date(t.createdAt).toLocaleDateString()}
                </td>
                <td className="muted">{t._count?.comments ?? 0}</td>
              </tr>
            ))}
            {!loading && data && data.items.length === 0 && (
              <tr>
                <td colSpan={6} className="muted" style={{ textAlign: 'center', padding: '2rem' }}>
                  No tickets match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {data && data.total > data.pageSize && (
          <div className="row" style={{ marginTop: '1rem', justifyContent: 'flex-end' }}>
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              ‹ Prev
            </button>
            <span className="muted">
              Page {data.page} of {Math.ceil(data.total / data.pageSize)}
            </span>
            <button
              disabled={data.page * data.pageSize >= data.total}
              onClick={() => setPage((p) => p + 1)}
            >
              Next ›
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
