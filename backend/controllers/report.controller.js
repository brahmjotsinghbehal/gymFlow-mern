const Member = require('../models/Member');
const Payment = require('../models/Payment');
const Attendance = require('../models/Attendance');
const asyncHandler = require('../utils/asyncHandler');
const mlClient = require('../services/mlClient');

exports.getReports = asyncHandler(async (req, res) => {
  const gymId = req.user.gymId;
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [activeCount, expiringCount, expiredCount, totalCount, allMembers, recentAttendance] =
    await Promise.all([
      Member.countDocuments({ gymId, status: 'active' }),
      Member.countDocuments({ gymId, status: 'expiring_soon' }),
      Member.countDocuments({ gymId, status: 'expired' }),
      Member.countDocuments({ gymId }),
      Member.find({ gymId }),
      Attendance.find({ gymId, checkInTime: { $gte: thirtyDaysAgo } }),
    ]);

  const paymentsByMethod = await Payment.aggregate([
    { $match: { gymId, status: 'paid' } },
    { $group: { _id: '$paymentMethod', total: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
  ]);

  const past7DaysAttendance = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const count = await Attendance.countDocuments({ gymId, date: dateStr });
    past7DaysAttendance.push({ date: dateStr, day: dayName, count });
  }

  const monthlyRevenue = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
    const monthLabel = start.toLocaleString('en-US', { month: 'short' });

    const payments = await Payment.find({
      gymId,
      status: 'paid',
      paymentDate: { $gte: start, $lte: end },
    });
    const sum = payments.reduce((acc, p) => acc + p.totalAmount, 0);
    monthlyRevenue.push({ month: monthLabel, revenue: sum });
  }

  // Count 30-day attendance per member for ML renewal prediction
  const attCountByMember = {};
  recentAttendance.forEach((a) => {
    const id = a.memberId.toString();
    attCountByMember[id] = (attCountByMember[id] || 0) + 1;
  });

  const memberFeatures = allMembers.map((m) =>
    mlClient.buildMemberFeatures(m, attCountByMember[m._id.toString()] || 0)
  );

  // Query Python Flask ML Microservice in parallel
  const [heatmapRes, renewalRes] = await Promise.all([
    mlClient.getRushHeatmap(recentAttendance),
    mlClient.predictRenewalsBatch(memberFeatures),
  ]);

  const renewalPredictions = (renewalRes.ok && renewalRes.data ? renewalRes.data : []).sort(
    (a, b) => a.renewalProbability - b.renewalProbability
  );

  res.json({
    success: true,
    data: {
      members: {
        total: totalCount,
        active: activeCount,
        expiringSoon: expiringCount,
        expired: expiredCount,
        retentionRate: totalCount > 0 ? Math.round(((activeCount + expiringCount) / totalCount) * 100) : 0,
      },
      revenueByMethod: paymentsByMethod.map((item) => ({
        method: item._id,
        amount: item.total,
        count: item.count,
      })),
      attendanceTrend: past7DaysAttendance,
      monthlyRevenue,
      mlOnline: heatmapRes.ok && renewalRes.ok,
      rushHeatmap: heatmapRes.ok ? heatmapRes.data : null,
      renewalPredictions,
    },
  });
});
