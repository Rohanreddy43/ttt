import { useEffect, useMemo, useState } from 'react';
import { api } from './api';

const initialRegister = { username: '', email: '', password: '', fullName: '' };
const initialLogin = { username: '', password: '' };
const initialHabit = {
  name: '',
  description: '',
  frequency: 'DAILY',
  expectedBehavior: '',
  conflictingBehavior: ''
};

function getNowLocalDateTime() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('habits');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [user, setUser] = useState(() => {
    const username = localStorage.getItem('username');
    const email = localStorage.getItem('email');
    return username ? { username, email } : null;
  });

  const [registerForm, setRegisterForm] = useState(initialRegister);
  const [loginForm, setLoginForm] = useState(initialLogin);
  const [habitForm, setHabitForm] = useState(initialHabit);
  const [logForm, setLogForm] = useState({
    habitId: '',
    action: '',
    timestamp: getNowLocalDateTime(),
    notes: '',
    actionType: 'COMPLETED'
  });

  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState([]);
  const [contradictions, setContradictions] = useState([]);
  const [analysisHabitId, setAnalysisHabitId] = useState('');
  const [analysis, setAnalysis] = useState(null);

  const isAuthenticated = useMemo(() => Boolean(localStorage.getItem('token')), []);

  const handleError = (e) => {
    setMessage('');
    setError(e.message || 'Unexpected error');
  };

  const handleSuccess = (text) => {
    setError('');
    setMessage(text);
  };

  const saveAuth = (auth) => {
    localStorage.setItem('token', auth.token);
    localStorage.setItem('username', auth.username);
    localStorage.setItem('email', auth.email || '');
    setUser({ username: auth.username, email: auth.email || '' });
  };

  const clearAuth = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('email');
    setUser(null);
  };

  const loadDashboard = async () => {
    try {
      const [habitData, logData, contradictionData] = await Promise.all([
        api.listHabits(),
        api.listBehaviorLogs(),
        api.listContradictions()
      ]);
      setHabits(habitData || []);
      setLogs(logData || []);
      setContradictions(contradictionData || []);
    } catch (e) {
      handleError(e);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    (async () => {
      try {
        const result = await api.validateToken();
        if (!result.valid) {
          clearAuth();
          return;
        }
        setUser({ username: result.username, email: result.email || '' });
        await loadDashboard();
      } catch {
        clearAuth();
      }
    })();
  }, []);

  const onRegister = async (e) => {
    e.preventDefault();
    try {
      const result = await api.register(registerForm);
      saveAuth(result);
      setRegisterForm(initialRegister);
      handleSuccess(result.message || 'Registered successfully');
      await loadDashboard();
    } catch (err) {
      handleError(err);
    }
  };

  const onLogin = async (e) => {
    e.preventDefault();
    try {
      const result = await api.login(loginForm);
      saveAuth(result);
      setLoginForm(initialLogin);
      handleSuccess(result.message || 'Logged in');
      await loadDashboard();
    } catch (err) {
      handleError(err);
    }
  };

  const onCreateHabit = async (e) => {
    e.preventDefault();
    try {
      await api.createHabit(habitForm);
      setHabitForm(initialHabit);
      handleSuccess('Habit created');
      await loadDashboard();
    } catch (err) {
      handleError(err);
    }
  };

  const onDeleteHabit = async (id) => {
    try {
      await api.deleteHabit(id);
      handleSuccess('Habit deleted');
      await loadDashboard();
    } catch (err) {
      handleError(err);
    }
  };

  const onCreateLog = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...logForm,
        habitId: Number(logForm.habitId)
      };
      await api.createBehaviorLog(payload);
      setLogForm({ ...logForm, action: '', notes: '' });
      handleSuccess('Behavior log added');
      await loadDashboard();
    } catch (err) {
      handleError(err);
    }
  };

  const onAnalyze = async (e) => {
    e.preventDefault();
    try {
      const result = await api.getAnalysis(analysisHabitId);
      setAnalysis(result);
      handleSuccess('Analysis ready');
    } catch (err) {
      handleError(err);
    }
  };

  const onLogout = () => {
    clearAuth();
    setHabits([]);
    setLogs([]);
    setContradictions([]);
    setAnalysis(null);
    setAnalysisHabitId('');
    handleSuccess('Logged out');
  };

  if (!localStorage.getItem('token')) {
    return (
      <div className="page">
        <header className="header">
          <h1>Habit Quest</h1>
          <p>React frontend + Spring Boot backend</p>
        </header>

        <div className="grid two">
          <section className="card">
            <h2>Register</h2>
            <form onSubmit={onRegister} className="stack">
              <input placeholder="Username" value={registerForm.username} onChange={(e) => setRegisterForm({ ...registerForm, username: e.target.value })} required />
              <input type="email" placeholder="Email" value={registerForm.email} onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })} required />
              <input placeholder="Full Name" value={registerForm.fullName} onChange={(e) => setRegisterForm({ ...registerForm, fullName: e.target.value })} />
              <input type="password" placeholder="Password" value={registerForm.password} onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })} required />
              <button type="submit">Create account</button>
            </form>
          </section>

          <section className="card">
            <h2>Login</h2>
            <form onSubmit={onLogin} className="stack">
              <input placeholder="Username" value={loginForm.username} onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })} required />
              <input type="password" placeholder="Password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} required />
              <button type="submit">Login</button>
            </form>
          </section>
        </div>

        {message && <p className="msg ok">{message}</p>}
        {error && <p className="msg err">{error}</p>}
      </div>
    );
  }

  return (
    <div className="page">
      <header className="header">
        <div>
          <h1>Habit Quest</h1>
          <p>{user?.username} {user?.email ? `(${user.email})` : ''}</p>
        </div>
        <button onClick={onLogout} className="danger">Logout</button>
      </header>

      <nav className="tabs">
        {['habits', 'logs', 'contradictions', 'analysis'].map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? 'tab active' : 'tab'}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </nav>

      {message && <p className="msg ok">{message}</p>}
      {error && <p className="msg err">{error}</p>}

      {activeTab === 'habits' && (
        <div className="grid two">
          <section className="card">
            <h2>Create Habit</h2>
            <form onSubmit={onCreateHabit} className="stack">
              <input placeholder="Habit name" value={habitForm.name} onChange={(e) => setHabitForm({ ...habitForm, name: e.target.value })} required />
              <textarea placeholder="Description" value={habitForm.description} onChange={(e) => setHabitForm({ ...habitForm, description: e.target.value })} />
              <select value={habitForm.frequency} onChange={(e) => setHabitForm({ ...habitForm, frequency: e.target.value })}>
                <option value="DAILY">DAILY</option>
                <option value="WEEKLY">WEEKLY</option>
                <option value="MONTHLY">MONTHLY</option>
              </select>
              <input placeholder="Expected behavior" value={habitForm.expectedBehavior} onChange={(e) => setHabitForm({ ...habitForm, expectedBehavior: e.target.value })} />
              <input placeholder="Conflicting behavior" value={habitForm.conflictingBehavior} onChange={(e) => setHabitForm({ ...habitForm, conflictingBehavior: e.target.value })} />
              <button type="submit">Save Habit</button>
            </form>
          </section>

          <section className="card">
            <h2>Habits ({habits.length})</h2>
            <ul className="list">
              {habits.map((habit) => (
                <li key={habit.id}>
                  <div>
                    <strong>{habit.name}</strong>
                    <p>{habit.frequency} {habit.isActive ? 'ACTIVE' : 'INACTIVE'}</p>
                  </div>
                  <button className="danger" onClick={() => onDeleteHabit(habit.id)}>Delete</button>
                </li>
              ))}
              {habits.length === 0 && <li>No habits yet</li>}
            </ul>
          </section>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="grid two">
          <section className="card">
            <h2>Add Behavior Log</h2>
            <form onSubmit={onCreateLog} className="stack">
              <select value={logForm.habitId} onChange={(e) => setLogForm({ ...logForm, habitId: e.target.value })} required>
                <option value="">Select habit</option>
                {habits.map((habit) => (
                  <option key={habit.id} value={habit.id}>{habit.name}</option>
                ))}
              </select>
              <input placeholder="Action" value={logForm.action} onChange={(e) => setLogForm({ ...logForm, action: e.target.value })} required />
              <input type="datetime-local" value={logForm.timestamp} onChange={(e) => setLogForm({ ...logForm, timestamp: e.target.value })} required />
              <select value={logForm.actionType} onChange={(e) => setLogForm({ ...logForm, actionType: e.target.value })}>
                <option value="COMPLETED">COMPLETED</option>
                <option value="MISSED">MISSED</option>
                <option value="CONFLICTING">CONFLICTING</option>
                <option value="NEUTRAL">NEUTRAL</option>
              </select>
              <textarea placeholder="Notes" value={logForm.notes} onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })} />
              <button type="submit">Add Log</button>
            </form>
          </section>

          <section className="card">
            <h2>Logs ({logs.length})</h2>
            <ul className="list">
              {logs.map((log) => (
                <li key={log.id}>
                  <div>
                    <strong>{log.habitName}</strong>
                    <p>{log.action} ({log.actionType})</p>
                  </div>
                </li>
              ))}
              {logs.length === 0 && <li>No logs yet</li>}
            </ul>
          </section>
        </div>
      )}

      {activeTab === 'contradictions' && (
        <section className="card">
          <h2>Contradictions ({contradictions.length})</h2>
          <ul className="list">
            {contradictions.map((c) => (
              <li key={c.id}>
                <div>
                  <strong>{c.contradictionType}</strong>
                  <p>{c.description}</p>
                  <p>Severity: {c.severity}</p>
                </div>
              </li>
            ))}
            {contradictions.length === 0 && <li>No contradictions detected</li>}
          </ul>
        </section>
      )}

      {activeTab === 'analysis' && (
        <section className="card">
          <h2>Habit Analysis</h2>
          <form onSubmit={onAnalyze} className="stack inline">
            <select value={analysisHabitId} onChange={(e) => setAnalysisHabitId(e.target.value)} required>
              <option value="">Select habit</option>
              {habits.map((habit) => (
                <option key={habit.id} value={habit.id}>{habit.name}</option>
              ))}
            </select>
            <button type="submit">Run Analysis</button>
          </form>

          {analysis && (
            <div className="analysis">
              <h3>{analysis.habitName}</h3>
              <p>Consistency: {analysis.consistencyScore}%</p>
              <p>Total logs: {analysis.totalBehaviorLogs}</p>
              <p>Completed: {analysis.completedActions}</p>
              <p>Missed: {analysis.missedActions}</p>
              <p>Conflicting: {analysis.conflictingActions}</p>
              <p>Contradictions: {analysis.contradictionsDetected}</p>
              {analysis.recommendations?.length > 0 && (
                <ul>
                  {analysis.recommendations.map((rec, idx) => (
                    <li key={idx}>{rec}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
