const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Project = require('../models/Project');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
      if (!req.user) return res.status(401).json({ message: 'User not found' });
      next();
    } catch (error) {
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }
  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'Admin') {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as admin' });
  }
};

const projectAdmin = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id || req.body.project);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    
    const isCreator = project.creator.toString() === req.user._id.toString();
    const member = project.members.find(m => m.user.toString() === req.user._id.toString());
    const isProjectAdmin = member && member.role === 'Admin';
    
    if (isCreator || isProjectAdmin || req.user.role === 'Admin') {
      req.project = project;
      next();
    } else {
      res.status(403).json({ message: 'Not authorized as project admin' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const projectMember = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id || req.body.project);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    
    const isCreator = project.creator.toString() === req.user._id.toString();
    const isMember = project.members.some(m => m.user.toString() === req.user._id.toString());
    
    if (isCreator || isMember || req.user.role === 'Admin') {
      req.project = project;
      next();
    } else {
      res.status(403).json({ message: 'Not a member of this project' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { protect, adminOnly, projectAdmin, projectMember };
