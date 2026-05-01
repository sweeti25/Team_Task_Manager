const express = require('express');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect, projectAdmin, projectMember } = require('../middleware/auth');
const router = express.Router();

router.post('/', protect, async (req, res) => {
  try {
    const { title, description, dueDate, priority, project, assignedTo } = req.body;
    if (!title || !project) return res.status(400).json({ message: 'Title and project are required' });
    const proj = await Project.findById(project);
    if (!proj) return res.status(404).json({ message: 'Project not found' });
    const isCreator = proj.creator.toString() === req.user._id.toString();
    const member = proj.members.find(m => m.user.toString() === req.user._id.toString());
    const isProjectAdmin = member && member.role === 'Admin';
    if (!isCreator && !isProjectAdmin && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Not authorized to create tasks in this project' });
    }
    const task = await Task.create({
      title,
      description,
      dueDate,
      priority,
      project,
      assignedTo,
      createdBy: req.user._id
    });
    await task.populate('assignedTo createdBy project', '-password');
    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/', protect, async (req, res) => {
  try {
    const projects = await Project.find({
      $or: [
        { creator: req.user._id },
        { 'members.user': req.user._id }
      ]
    });
    const projectIds = projects.map(p => p._id.toString());
    const tasks = await Task.find({ project: { $in: projectIds } })
      .populate('assignedTo createdBy project', '-password')
      .sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo createdBy project', '-password');
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const project = await Project.findById(task.project);
    const isMember = project.members.some(m => m.user.toString() === req.user._id.toString());
    const isCreator = project.creator.toString() === req.user._id.toString();
    if (!isMember && !isCreator && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Not authorized to view this task' });
    }
    res.json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const project = await Project.findById(task.project);
    const isCreator = project.creator.toString() === req.user._id.toString();
    const member = project.members.find(m => m.user.toString() === req.user._id.toString());
    const isProjectAdmin = member && member.role === 'Admin';
    const isAssigned = task.assignedTo && task.assignedTo.toString() === req.user._id.toString();
    if (!isCreator && !isProjectAdmin && !isAssigned && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Not authorized to update this task' });
    }
    if (!isCreator && !isProjectAdmin && req.user.role !== 'Admin') {
      const allowed = ['status'];
      const keys = Object.keys(req.body);
      const hasUnauthorized = keys.some(k => !allowed.includes(k));
      if (hasUnauthorized) {
        return res.status(403).json({ message: 'Members can only update task status' });
      }
    }
    const updated = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('assignedTo createdBy project', '-password');
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const project = await Project.findById(task.project);
    const isCreator = project.creator.toString() === req.user._id.toString();
    const member = project.members.find(m => m.user.toString() === req.user._id.toString());
    const isProjectAdmin = member && member.role === 'Admin';
    if (!isCreator && !isProjectAdmin && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Not authorized to delete this task' });
    }
    await task.deleteOne();
    res.json({ message: 'Task removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
