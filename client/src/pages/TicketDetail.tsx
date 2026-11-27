import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  api,
  type Comment,
  type TicketDetail,
  type TicketPriority,
  type TicketStatus,
  type User,
} from '../api';
import { useAuth } from '../auth';

const STATUSES: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const PRIORITIES: TicketPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState('');

  const load = useCallback(() => {
    if (!id) return;
    api<TicketDetail>(`/tickets/${id}`).then(setTicket).catch((e) => setError((e as Error).message));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      api<User[]>('/users').then(setUsers).catch(() => void 0);
    }
  }, [user?.role]);

  async function patch(update: Record<string, unknown>) {
    if (!id) return;
    try {
      await api(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(update) });
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function submitComment(e: FormEvent) {
    e.preventDefault();
    if (!id || !commentBody.trim()) return;
    try {
      const c = await api<Comment>(`/tickets/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body: commentBody }),
      });
      setTicket((prev) => (prev ? { ...prev, comments: [...prev.comments, c] } : prev));
      setCommentBody('');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  if (error && !ticket) return <div className="container"><div className="error">{error}</div></div>;
  if (!ticket) return <div className="container">Loading…</div>;

  const isAdmin = user?.role === 'ADMIN';

  return (
    <div className="container">
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>{ticket.title}</h2>
          <div className="row">
            <span className={`badge ${ticket.status}`}>{ticket.status}</span>
            <span className={`badge ${ticket.priority}`}>{ticket.priority}</span>
          </div>
        </div>
        <p className="muted">
          Opened by {ticket.creator.name} · {new Date(ticket.createdAt).toLocaleString()}
          {ticket.category && <> · {ticket.category}</>}
          {ticket.dueAt && <> · Due {new Date(ticket.dueAt).toLocaleString()}</>}
        </p>
        <p style={{ whiteSpace: 'pre-wrap' }}>{ticket.description}</p>

        <div className="row" style={{ marginTop: '1rem' }}>
          <div className="field" style={{ flex: 1 }}>
            <label>Status</label>
            <select
              value={ticket.status}
              onChange={(e) => patch({ status: e.target.value })}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          {isAdmin && (
            <>
              <div className="field" style={{ flex: 1 }}>
                <label>Priority</label>
                <select
                  value={ticket.priority}
                  onChange={(e) => patch({ priority: e.target.value })}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label>Assignee</label>
                <select
                  value={ticket.assignee?.id ?? ''}
                  onChange={(e) => patch({ assigneeId: e.target.value || null })}
                >
                  <option value="">Unassigned</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label>Due date</label>
                <input
                  type="datetime-local"
                  value={ticket.dueAt ? ticket.dueAt.slice(0, 16) : ''}
                  onChange={(e) =>
                    patch({
                      dueAt: e.target.value ? new Date(e.target.value).toISOString() : null,
                    })
                  }
                />
              </div>
            </>
          )}
        </div>
        {error && <div className="error">{error}</div>}
      </div>

      <div className="card">
        <h3>Comments</h3>
        {ticket.comments.length === 0 && <p className="muted">No comments yet.</p>}
        {ticket.comments.map((c) => (
          <div key={c.id} style={{ marginBottom: '0.75rem' }}>
            <div className="muted">
              <strong>{c.author.name}</strong> · {new Date(c.createdAt).toLocaleString()}
            </div>
            <div style={{ whiteSpace: 'pre-wrap' }}>{c.body}</div>
          </div>
        ))}
        <form onSubmit={submitComment} style={{ marginTop: '1rem' }}>
          <div className="field">
            <textarea
              rows={3}
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Add a comment…"
            />
          </div>
          <button className="primary" type="submit" disabled={!commentBody.trim()}>
            Post comment
          </button>
        </form>
      </div>

      <div className="card">
        <h3>History</h3>
        {ticket.history.length === 0 && <p className="muted">No changes yet.</p>}
        <ul style={{ paddingLeft: '1.25rem' }}>
          {ticket.history.map((h) => (
            <li key={h.id} className="muted">
              {new Date(h.createdAt).toLocaleString()} — {h.user.name} changed{' '}
              <strong>{h.field}</strong> from{' '}
              <code>{h.oldValue ?? '—'}</code> to <code>{h.newValue ?? '—'}</code>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
