const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:5001';

async function postML(path, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  try {
    const res = await fetch(`${ML_SERVICE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`ML service returned ${res.status}`);
    const json = await res.json();
    return { ok: true, data: json.data };
  } catch (err) {
    return { ok: false, error: err.message, data: null };
  } finally {
    clearTimeout(timeout);
  }
}

function buildMemberFeatures(member, attendance30d = 0) {
  const now = new Date();
  const end = new Date(member.membershipEndDate);
  const joined = new Date(member.joinedDate || member.createdAt || now);

  const daysRemaining = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
  const tenureMonths = Math.max(0.5, (now - joined) / (1000 * 60 * 60 * 24 * 30));

  return {
    id: member._id.toString(),
    name: member.name,
    planName: member.planName || 'Basic',
    paymentStatus: member.paymentStatus || 'paid',
    attendance30d,
    daysRemaining,
    tenureMonths: Number(tenureMonths.toFixed(1)),
  };
}

async function getRushHeatmap(attendanceRecords) {
  const payload = attendanceRecords.map((a) => ({
    checkInTime: a.checkInTime,
    date: a.date,
  }));
  return postML('/api/ml/rush-heatmap', { attendance: payload });
}

async function predictRenewalsBatch(memberFeatureList) {
  if (!memberFeatureList.length) return { ok: true, data: [] };
  return postML('/api/ml/predict-renewal', { members: memberFeatureList });
}

async function predictSingleRenewal(memberFeatures) {
  return postML('/api/ml/predict-renewal', { member: memberFeatures });
}

module.exports = {
  buildMemberFeatures,
  getRushHeatmap,
  predictRenewalsBatch,
  predictSingleRenewal,
};
