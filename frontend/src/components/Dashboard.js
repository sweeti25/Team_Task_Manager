import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setStats(res.data);
    } catch (err) {
      setError('Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      <div className="stats-grid">
        <div className="stat-card total">
          <h3>Total Tasks</h3>
          <p className="stat-value">{stats.totalTasks}</p>
        </div>
        <div className="stat-card overdue">
          <h3>Overdue Tasks</h3>
          <p className="stat-value">{stats.overdueTasks}</p>
        </div>
        <div className="stat-card todo">
          <h3>To Do</h3>
          <p className="stat-value">{stats.tasksByStatus['To Do']}</p>
        </div>
        <div className="stat-card inprogress">
          <h3>In Progress</h3>
          <p className="stat-value">{stats.tasksByStatus['In Progress']}</p>
        </div>
        <div className="stat-card done">
          <h3>Done</h3>
          <p className="stat-value">{stats.tasksByStatus['Done']}</p>
        </div>
      </div>

      <div className="dashboard-sections">
        <div className="section-card">
          <h3>Tasks Per User</h3>
          {Object.keys(stats.tasksPerUser).length === 0 ? (
            <p>No tasks assigned yet.</p>
          ) : (
            <ul className="list">
              {Object.entries(stats.tasksPerUser).map(([user, count]) => (
                <li key={user}><span>{user}</span><span>{count}</span></li>
              ))}
            </ul>
          )}
        </div>

        <div className="section-card">
          <h3>Overdue Tasks</h3>
          {stats.overdueTaskList.length === 0 ? (
            <p>No overdue tasks. Great job!</p>
          ) : (
            <ul className="list overdue-list">
              {stats.overdueTaskList.map(task => (
                <li key={task._id}>
                  <Link to={`/projects/${task.project._id}`}>{task.title}</Link>
                  <span className="date">{new Date(task.dueDate).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
