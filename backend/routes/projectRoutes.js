const express = require('express');
const Project = require('../models/Project');
const User = require('../models/User');
const { protect, projectAdmin, projectMember } = require('../middleware/auth');
const router = express.Router();

router.post('/', protect, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: 'Project name is required' });
    const project = await Project.create({
      name,
      description,
      creator: req.user._id,
      members: [{ user: req.user._id, role: 'Admin' }]
    });
    await project.populate('creator members.user');
    res.status(201).json(project);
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
    }).populate('creator members.user', '-password');
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/:id', protect, projectMember, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('creator members.user', '-password');
    res.json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/:id/members', protect, projectAdmin, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found' });
    const project = req.project;
    const alreadyMember = project.members.some(m => m.user.toString() === user._id.toString());
    if (alreadyMember) return res.status(400).json({ message: 'User is already a member' });
    project.members.push({ user: user._id, role: 'Member' });
    await project.save();
    await project.populate('creator members.user', '-password');
    res.json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/:id/members/:userId', protect, projectAdmin, async (req, res) => {
  try {
    const project = req.project;
    if (req.params.userId === project.creator.toString()) {
      return res.status(400).json({ message: 'Cannot remove project creator' });
    }
    project.members = project.members.filter(m => m.user.toString() !== req.params.userId);
    await project.save();
    await project.populate('creator members.user', '-password');
    res.json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
