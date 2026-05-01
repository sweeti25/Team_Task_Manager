const express = require('express');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect } = require('../middleware/auth');
const router = express.Router();

router.get('/stats', protect, async (req, res) => {
  try {
    const projects = await Project.find({
      $or: [
        { creator: req.user._id },
        { 'members.user': req.user._id }
      ]
    });
    const projectIds = projects.map(p => p._id.toString());
    const allTasks = await Task.find({ project: { $in: projectIds } })
      .populate('assignedTo', 'name')
      .populate('project', 'name');
    const totalTasks = allTasks.length;
    const tasksByStatus = {
      'To Do': 0,
      'In Progress': 0,
      'Done': 0
    };
    allTasks.forEach(t => {
      if (tasksByStatus[t.status] !== undefined) tasksByStatus[t.status]++;
    });
    const tasksPerUser = {};
    allTasks.forEach(t => {
      const userName = t.assignedTo ? t.assignedTo.name : 'Unassigned';
      if (!tasksPerUser[userName]) tasksPerUser[userName] = 0;
      tasksPerUser[userName]++;
    });
    const now = new Date();
    const overdueTasks = allTasks.filter(t => {
      return t.dueDate && new Date(t.dueDate) < now && t.status !== 'Done';
    });
    res.json({
      totalTasks,
      tasksByStatus,
      tasksPerUser,
      overdueTasks: overdueTasks.length,
      overdueTaskList: overdueTasks.map(t => ({
        _id: t._id,
        title: t.title,
        dueDate: t.dueDate,
        status: t.status,
        project: t.project
      }))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
