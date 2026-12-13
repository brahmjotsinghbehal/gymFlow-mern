const Plan = require('../models/Plan');
const Member = require('../models/Member');
const asyncHandler = require('../utils/asyncHandler');

exports.getPlans = asyncHandler(async (req, res) => {
  const plans = await Plan.find({ gymId: req.user.gymId }).sort({ price: 1 });

  const plansWithCounts = await Promise.all(
    plans.map(async (p) => {
      const subscribersCount = await Member.countDocuments({
        gymId: req.user.gymId,
        planId: p._id,
        status: { $in: ['active', 'expiring_soon'] },
      });
      return { ...p.toObject(), subscribersCount };
    })
  );

  res.json({ success: true, data: plansWithCounts });
});

exports.createPlan = asyncHandler(async (req, res) => {
  const { name, price, durationMonths, description, features } = req.body;
  if (!name || price === undefined) {
    return res.status(400).json({ success: false, message: 'Plan name and price are required.' });
  }

  const plan = await Plan.create({
    gymId: req.user.gymId,
    name,
    price: Number(price),
    durationMonths: Number(durationMonths) || 1,
    description: description || '',
    features: Array.isArray(features) ? features : features ? features.split(',').map((s) => s.trim()) : [],
  });

  res.status(201).json({ success: true, message: 'Plan created successfully.', data: plan });
});

exports.updatePlan = asyncHandler(async (req, res) => {
  const plan = await Plan.findOne({ _id: req.params.id, gymId: req.user.gymId });
  if (!plan) return res.status(404).json({ success: false, message: 'Plan not found.' });

  const { name, price, durationMonths, description, features, isActive } = req.body;
  if (name) plan.name = name;
  if (price !== undefined) plan.price = Number(price);
  if (durationMonths !== undefined) plan.durationMonths = Number(durationMonths);
  if (description !== undefined) plan.description = description;
  if (features !== undefined) {
    plan.features = Array.isArray(features) ? features : features.split(',').map((s) => s.trim());
  }
  if (isActive !== undefined) plan.isActive = Boolean(isActive);

  await plan.save();
  res.json({ success: true, message: 'Plan updated successfully.', data: plan });
});

exports.deletePlan = asyncHandler(async (req, res) => {
  const plan = await Plan.findOneAndDelete({ _id: req.params.id, gymId: req.user.gymId });
  if (!plan) return res.status(404).json({ success: false, message: 'Plan not found.' });
  res.json({ success: true, message: 'Plan deleted successfully.' });
});
