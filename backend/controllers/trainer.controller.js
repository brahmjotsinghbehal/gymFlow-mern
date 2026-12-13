const Trainer = require('../models/Trainer');
const Member = require('../models/Member');
const asyncHandler = require('../utils/asyncHandler');

exports.getTrainers = asyncHandler(async (req, res) => {
  const trainers = await Trainer.find({ gymId: req.user.gymId }).sort({ name: 1 });

  const trainersWithCounts = await Promise.all(
    trainers.map(async (t) => {
      const assignedMembersCount = await Member.countDocuments({
        gymId: req.user.gymId,
        assignedTrainer: t._id,
      });
      return { ...t.toObject(), assignedMembersCount };
    })
  );

  res.json({ success: true, data: trainersWithCounts });
});

exports.createTrainer = asyncHandler(async (req, res) => {
  const { name, role, specialization, phone, email, shift, status } = req.body;
  if (!name || !phone) {
    return res.status(400).json({ success: false, message: 'Trainer name and phone are required.' });
  }

  const trainer = await Trainer.create({
    gymId: req.user.gymId,
    name,
    role: role || 'Fitness Coach',
    specialization: specialization || 'Strength Training',
    phone,
    email: email || '',
    shift: shift || 'Morning (06:00 AM - 02:00 PM)',
    status: status || 'active',
  });

  res.status(201).json({ success: true, message: 'Trainer created successfully.', data: trainer });
});

exports.updateTrainer = asyncHandler(async (req, res) => {
  const trainer = await Trainer.findOne({ _id: req.params.id, gymId: req.user.gymId });
  if (!trainer) return res.status(404).json({ success: false, message: 'Trainer not found.' });

  const fields = ['name', 'role', 'specialization', 'phone', 'email', 'shift', 'status'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) trainer[f] = req.body[f];
  });

  await trainer.save();
  res.json({ success: true, message: 'Trainer updated successfully.', data: trainer });
});

exports.deleteTrainer = asyncHandler(async (req, res) => {
  const trainer = await Trainer.findOneAndDelete({ _id: req.params.id, gymId: req.user.gymId });
  if (!trainer) return res.status(404).json({ success: false, message: 'Trainer not found.' });
  res.json({ success: true, message: 'Trainer deleted successfully.' });
});
