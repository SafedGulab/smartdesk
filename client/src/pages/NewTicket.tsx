import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type TicketPriority } from '../api';

const PRIORITIES: TicketPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

interface Suggestion {
  category: string | null;
  confidence: number;
}

export default function NewTicket() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('MEDIUM');
  const [category, setCategory] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function suggestCategory() {
    const text = `${title}\n${description}`.trim();
    if (!text) return;
    try {
      const s = await api<Suggestion>('/classify', {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      setSuggestion(s);
    } catch {
      /* ignore */
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const ticket = await api<{ id: string }>('/tickets', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          priority,
          category: category || undefined,
          dueAt: dueAt ? new Date(dueAt).toISOString() : undefined,
        }),
      });
      navigate(`/tickets/${ticket.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: 640 }}>
        <h2>New ticket</h2>
        <form onSubmit={onSubmit}>
          <div className="field">
            <label>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="field">
            <label>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={suggestCategory}
              rows={6}
              required
            />
          </div>
          <div className="row">
            <div className="field" style={{ flex: 1 }}>
              <label>Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label>Category (optional)</label>
              <input value={category} onChange={(e) => setCategory(e.target.value)} />
              {suggestion?.category && suggestion.category !== category && (
                <div className="muted" style={{ marginTop: 4 }}>
                  Suggested:{' '}
                  <button
                    type="button"
                    onClick={() => setCategory(suggestion.category ?? '')}
                    style={{ padding: '2px 8px' }}
                  >
                    {suggestion.category} ({(suggestion.confidence * 100).toFixed(0)}%)
                  </button>
                </div>
              )}
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label>Due date (optional)</label>
              <input
                type="datetime-local"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
              />
            </div>
          </div>
          <button className="primary" type="submit" disabled={busy}>
            {busy ? 'Creating…' : 'Create ticket'}
          </button>
          {error && <div className="error">{error}</div>}
        </form>
      </div>
    </div>
  );
}
