const Project = require('../models/Project');
const Task = require('../models/Task'); // for project detail

// @desc    Create new project
// @route   POST /api/projects
exports.createProject = async (req, res) => {
  try {
    const { title, description, members } = req.body;

    const project = await Project.create({
      title,
      description,
      owner: req.user.id, // from auth middleware
      members: members ? [...members, req.user.id] : [req.user.id]
    });

    res.status(201).json({
      success: true,
      data: project
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Get all projects for current user
// @route   GET /api/projects
exports.getProjects = async (req, res) => {
  try {
    const projects = await Project.find({
      members: req.user.id
    }).populate('owner', 'username email');

    res.status(200).json({
      success: true,
      count: projects.length,
      data: projects
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Get single project detail
// @route   GET /api/projects/:id
exports.getProjectById = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'username email')
      .populate('members', 'username email');

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // 🔥 Get tasks for this project
    const tasks = await Task.find({ project: project._id })
      .populate('assignedTo', 'username');

    // 🔥 Calculate progress
    const total = tasks.length;
    const done = tasks.filter(t => t.status === 'done').length;
    const progress = total === 0 ? 0 : (done / total) * 100;

    res.status(200).json({
      success: true,
      data: {
        project,
        tasks,
        progress
      }
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Update project
// @route   PUT /api/projects/:id
exports.updateProject = async (req, res) => {
  try {
    let project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // 🔒 Only owner can update
    if (project.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    project = await Project.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      data: project
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Delete project
// @route   DELETE /api/projects/:id
exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // 🔒 Only owner can delete
    if (project.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    // 🔥 delete all tasks in this project (important)
    await Task.deleteMany({ project: project._id });

    await project.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Project deleted'
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Join a project
// @route   POST /api/projects/:id/join
exports.joinProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    //  Check if user already in project
    const alreadyMember = project.members.some(
    member => member.toString() === req.user.id
  );

    if (alreadyMember) {
      return res.status(400).json({
        success: false,
        message: 'Already joined this project'
      });
    }

    project.members.push(req.user.id);
    await project.save();

    res.status(200).json({
      success: true,
      message: 'Joined project successfully',
      data: project
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};