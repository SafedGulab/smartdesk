import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api';

interface Summary {
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  overdue: number;
  avgResolutionHours: number | null;
  workload: { assigneeId: string | null; open: number }[];
}

const STATUS_COLORS: Record<string, string> = {
  OPEN: '#1d4ed8',
  IN_PROGRESS: '#d97706',
  RESOLVED: '#16a34a',
  CLOSED: '#6b7280',
};
const PRIORITY_COLORS: Record<string, string> = {
  LOW: '#4338ca',
  MEDIUM: '#d97706',
  HIGH: '#9f1239',
  URGENT: '#991b1b',
};

export default function Dashboard() {
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Summary>('/analytics/summary')
      .then(setData)
      .catch((e) => setError((e as Error).message));
  }, []);

  if (error)
    return (
      <div className="container">
        <div className="error">{error}</div>
      </div>
    );
  if (!data) return <div className="container">Loading…</div>;

  const statusData = Object.entries(data.byStatus).map(([name, value]) => ({ name, value }));
  const priorityData = Object.entries(data.byPriority).map(([name, value]) => ({ name, value }));

  return (
    <div className="container">
      <div className="row" style={{ alignItems: 'stretch', marginBottom: '1rem' }}>
        <div className="card" style={{ flex: 1, minWidth: 200 }}>
          <div className="muted">Overdue</div>
          <div style={{ fontSize: '2rem', fontWeight: 600 }}>{data.overdue}</div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 200 }}>
          <div className="muted">Avg resolution time</div>
          <div style={{ fontSize: '2rem', fontWeight: 600 }}>
            {data.avgResolutionHours == null ? '—' : `${data.avgResolutionHours.toFixed(1)}h`}
          </div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 200 }}>
          <div className="muted">Total tickets</div>
          <div style={{ fontSize: '2rem', fontWeight: 600 }}>
            {Object.values(data.byStatus).reduce((a, b) => a + b, 0)}
          </div>
        </div>
      </div>

      <div className="row" style={{ alignItems: 'stretch' }}>
        <div className="card" style={{ flex: 1, minWidth: 320 }}>
          <h3>By status</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" outerRadius={90} label>
                  {statusData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={STATUS_COLORS[entry.name] ?? '#999'}
                    />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 320 }}>
          <h3>By priority</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={priorityData}>
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value">
                  {priorityData.map((entry) => (
                    <Cell key={entry.name} fill={PRIORITY_COLORS[entry.name] ?? '#999'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
