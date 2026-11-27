import { useCallback, useEffect, useState } from 'react';
import { api, type Role } from '../api';
import { useAuth } from '../auth';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  _count: { createdTickets: number; assignedTickets: number };
}

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api<AdminUser[]>('/users').then(setUsers).catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setRole(id: string, role: Role) {
    try {
      await api(`/users/${id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  if (me?.role !== 'ADMIN') {
    return (
      <div className="container">
        <div className="card">Admin access required.</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        <h2>Users</h2>
        {error && <div className="error">{error}</div>}
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Created</th>
              <th>Assigned</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <span className={`badge ${u.role === 'ADMIN' ? 'URGENT' : 'OPEN'}`}>
                    {u.role}
                  </span>
                </td>
                <td className="muted">{u._count.createdTickets}</td>
                <td className="muted">{u._count.assignedTickets}</td>
                <td>
                  {u.id !== me.id && (
                    <button
                      onClick={() => setRole(u.id, u.role === 'ADMIN' ? 'USER' : 'ADMIN')}
                    >
                      Make {u.role === 'ADMIN' ? 'USER' : 'ADMIN'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
