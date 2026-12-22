const applicationService = require('../services/application.service');
const { asyncHandler } = require('../utils/asyncHandler');

const create = asyncHandler(async (req, res) => {
  const application = await applicationService.createApplication(req.userId, req.body);
  res.status(201).json({
    success: true,
    message: 'Application saved successfully',
    data: { application },
  });
});

const list = asyncHandler(async (req, res) => {
  const result = await applicationService.listApplications(req.userId, req.query);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const checkDuplicate = asyncHandler(async (req, res) => {
  const existingApplication = await applicationService.findDuplicateByUrl(
    req.userId,
    req.query.url
  );
  res.status(200).json({
    success: true,
    data: {
      isDuplicate: Boolean(existingApplication),
      existingApplication: existingApplication || null,
    },
  });
});

const getById = asyncHandler(async (req, res) => {
  const result = await applicationService.getApplicationById(req.userId, req.params.id);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const update = asyncHandler(async (req, res) => {
  const application = await applicationService.updateApplication(
    req.userId,
    req.params.id,
    req.body
  );
  res.status(200).json({
    success: true,
    message: 'Application updated successfully',
    data: { application },
  });
});

const updateStatus = asyncHandler(async (req, res) => {
  const application = await applicationService.updateApplicationStatus(
    req.userId,
    req.params.id,
    req.body
  );
  res.status(200).json({
    success: true,
    message: 'Application status updated',
    data: { application },
  });
});

const remove = asyncHandler(async (req, res) => {
  const result = await applicationService.deleteApplication(req.userId, req.params.id);
  res.status(200).json({
    success: true,
    message: 'Application deleted successfully',
    data: result,
  });
});

module.exports = {
  create,
  list,
  checkDuplicate,
  getById,
  update,
  updateStatus,
  remove,
};
