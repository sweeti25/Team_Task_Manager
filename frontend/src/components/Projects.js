import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data);
    } catch (err) {
      setError('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/projects', form);
      setProjects([...projects, res.data]);
      setForm({ name: '', description: '' });
      setShowForm(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create project');
    }
  };

  const getRole = (project) => {
    const member = project.members?.find(m => m.user?._id === project.creator?._id);
    return 'Admin';
  };

  if (loading) return <div className="loading">Loading projects...</div>;

  return (
    <div className="projects">
      <div className="page-header">
        <h1>Projects</h1>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Create Project'}
        </button>
      </div>

      {showForm && (
        <form className="form-card" onSubmit={handleCreate}>
          <h3>Create New Project</h3>
          {error && <div className="error-message">{error}</div>}
          <div className="form-group">
            <label>Name</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows="3" />
          </div>
          <button type="submit" className="btn-primary">Create</button>
        </form>
      )}

      <div className="project-grid">
        {projects.map(project => (
          <div className="project-card" key={project._id}>
            <h3><Link to={`/projects/${project._id}`}>{project.name}</Link></h3>
            <p className="description">{project.description || 'No description'}</p>
            <div className="project-meta">
              <span>By {project.creator?.name}</span>
              <span>{project.members?.length || 1} member(s)</span>
            </div>
          </div>
        ))}
        {projects.length === 0 && <p className="empty">No projects yet. Create your first project!</p>}
      </div>
    </div>
  );
};

export default Projects;
