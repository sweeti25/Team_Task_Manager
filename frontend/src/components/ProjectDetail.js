import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', dueDate: '', priority: 'Medium', assignedTo: '' });
  const [memberEmail, setMemberEmail] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    fetchProject();
    fetchTasks();
  }, [id]);

  const fetchProject = async () => {
    try {
      const res = await api.get(`/projects/${id}`);
      setProject(res.data);
    } catch (err) {
      setError('Failed to load project');
    }
  };

  const fetchTasks = async () => {
    try {
      const res = await api.get('/tasks');
      setTasks(res.data.filter(t => t.project?._id === id || t.project === id));
    } catch (err) {
      setError('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const isProjectAdmin = () => {
    if (!project || !user) return false;
    if (project.creator?._id === user._id) return true;
    const member = project.members?.find(m => m.user?._id === user._id);
    return member?.role === 'Admin' || user.role === 'Admin';
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/projects/${id}/members`, { email: memberEmail });
      setProject(res.data);
      setMemberEmail('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add member');
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member?')) return;
    try {
      const res = await api.delete(`/projects/${id}/members/${userId}`);
      setProject(res.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove member');
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', { ...taskForm, project: id });
      setTaskForm({ title: '', description: '', dueDate: '', priority: 'Medium', assignedTo: '' });
      setShowTaskForm(false);
      fetchTasks();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create task');
    }
  };

  const handleStatusChange = async (taskId, status) => {
    try {
      await api.put(`/tasks/${taskId}`, { status });
      fetchTasks();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      fetchTasks();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete task');
    }
  };

  const filteredTasks = statusFilter === 'All' ? tasks : tasks.filter(t => t.status === statusFilter);

  const getPriorityClass = (p) => {
    if (p === 'High') return 'priority-high';
    if (p === 'Medium') return 'priority-medium';
    return 'priority-low';
  };

  const getStatusClass = (s) => {
    if (s === 'Done') return 'status-done';
    if (s === 'In Progress') return 'status-inprogress';
    return 'status-todo';
  };

  if (loading) return <div className="loading">Loading project...</div>;
  if (!project) return <div className="error-message">Project not found</div>;

  return (
    <div className="project-detail">
      <button className="btn-back" onClick={() => navigate('/projects')}>Back to Projects</button>
      <h1>{project.name}</h1>
      <p className="description">{project.description || 'No description'}</p>

      <div className="detail-grid">
        <div className="detail-section">
          <h3>Members</h3>
          <ul className="member-list">
            <li>
              <span>{project.creator?.name}</span>
              <span className="role-badge">Creator</span>
            </li>
            {project.members?.filter(m => m.user?._id !== project.creator?._id).map(m => (
              <li key={m.user?._id}>
                <span>{m.user?.name}</span>
                <span className="role-badge">{m.role}</span>
                {isProjectAdmin() && (
                  <button className="btn-small btn-danger" onClick={() => handleRemoveMember(m.user?._id)}>Remove</button>
                )}
              </li>
            ))}
          </ul>
          {isProjectAdmin() && (
            <form className="inline-form" onSubmit={handleAddMember}>
              <input type="email" placeholder="Member email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} required />
              <button type="submit" className="btn-small btn-primary">Add</button>
            </form>
          )}
        </div>

        <div className="detail-section tasks-section">
          <div className="section-header">
            <h3>Tasks</h3>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Status</option>
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Done">Done</option>
            </select>
            {isProjectAdmin() && (
              <button className="btn-small btn-primary" onClick={() => setShowTaskForm(!showTaskForm)}>
                {showTaskForm ? 'Cancel' : 'New Task'}
              </button>
            )}
          </div>

          {showTaskForm && (
            <form className="form-card" onSubmit={handleCreateTask}>
              <div className="form-group">
                <label>Title</label>
                <input type="text" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} rows="2" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Due Date</label>
                  <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Assign To</label>
                <select value={taskForm.assignedTo} onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}>
                  <option value="">Unassigned</option>
                  {project.creator && (
                    <option value={project.creator._id}>{project.creator.name} (Creator)</option>
                  )}
                  {project.members?.filter(m => m.user?._id !== project.creator?._id).map(m => (
                    <option key={m.user._id} value={m.user._id}>{m.user.name} ({m.role})</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn-primary">Create Task</button>
            </form>
          )}

          <div className="task-list">
            {filteredTasks.length === 0 && <p className="empty">No tasks found.</p>}
            {filteredTasks.map(task => (
              <div className={`task-card ${getPriorityClass(task.priority)}`} key={task._id}>
                <div className="task-header">
                  <h4>{task.title}</h4>
                  <span className={`status-badge ${getStatusClass(task.status)}`}>{task.status}</span>
                </div>
                <p className="task-desc">{task.description || 'No description'}</p>
                <div className="task-meta">
                  <span className={`priority-badge ${getPriorityClass(task.priority)}`}>{task.priority}</span>
                  {task.dueDate && <span className="due-date">Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
                  <span>Assigned: {task.assignedTo?.name || 'Unassigned'}</span>
                </div>
                <div className="task-actions">
                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(task._id, e.target.value)}
                  >
                    <option>To Do</option>
                    <option>In Progress</option>
                    <option>Done</option>
                  </select>
                  {isProjectAdmin() && (
                    <button className="btn-small btn-danger" onClick={() => handleDeleteTask(task._id)}>Delete</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectDetail;
