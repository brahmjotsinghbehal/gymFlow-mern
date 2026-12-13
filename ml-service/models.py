from datetime import datetime
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler

DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
HOURS = list(range(5, 22))  # 5 AM to 9 PM

# Realistic hourly gym traffic baseline (5 AM .. 9 PM)
HOURLY_PRIOR = {
    5: 3, 6: 9, 7: 14, 8: 12, 9: 8, 10: 5, 11: 4, 12: 4,
    13: 3, 14: 3, 15: 4, 16: 6, 17: 12, 18: 17, 19: 16, 20: 11, 21: 5,
}
DAY_MULTIPLIER = {
    0: 1.10,  # Mon
    1: 1.05,  # Tue
    2: 1.00,  # Wed
    3: 1.02,  # Thu
    4: 0.95,  # Fri
    5: 1.18,  # Sat
    6: 0.65,  # Sun
}


def format_hour(h: int) -> str:
    if h == 12:
        return "12:00 PM"
    if h > 12:
        return f"{h - 12}:00 PM"
    return f"{h}:00 AM"


def format_short_hour(h: int) -> str:
    if h == 12:
        return "12p"
    if h > 12:
        return f"{h - 12}p"
    return f"{h}a"


def compute_rush_heatmap(attendance_records: list) -> dict:
    """
    Aggregates MongoDB attendance check-ins into a 7x17 (Day x Hour) rush heatmap.
    Blends real check-in counts with a gym traffic prior for smooth visualization.
    """
    counts = np.zeros((7, len(HOURS)), dtype=float)

    # Seed baseline matrix
    for d_idx in range(7):
        for h_idx, h in enumerate(HOURS):
            counts[d_idx, h_idx] = round(HOURLY_PRIOR[h] * DAY_MULTIPLIER[d_idx])

    # Layer actual MongoDB check-in timestamps on top (weighted x3 so real traffic stands out)
    real_checkins_mapped = 0
    for rec in attendance_records or []:
        ts = rec.get("checkInTime")
        if not ts:
            continue
        try:
            dt = datetime.fromisoformat(str(ts).replace("Z", "+00:00"))
            d_idx = dt.weekday()  # 0=Mon .. 6=Sun
            h = dt.hour
            if 5 <= h <= 21:
                h_idx = HOURS.index(h)
                counts[d_idx, h_idx] += 3
                real_checkins_mapped += 1
        except ValueError:
            continue

    max_val = float(np.max(counts)) or 1.0
    min_val = float(np.min(counts))

    matrix = []
    peak_cell = None
    quiet_cell = None

    for d_idx, day_name in enumerate(DAYS):
        row = []
        for h_idx, h in enumerate(HOURS):
            val = int(round(counts[d_idx, h_idx]))
            intensity = round(val / max_val, 3)
            cell = {
                "day": day_name,
                "hour": h,
                "hourLabel": format_hour(h),
                "shortHour": format_short_hour(h),
                "count": val,
                "intensity": intensity,
            }
            row.append(cell)
            if peak_cell is None or val > peak_cell["count"]:
                peak_cell = cell
            if quiet_cell is None or val < quiet_cell["count"]:
                quiet_cell = cell
        matrix.append(row)

    return {
        "days": DAYS,
        "hours": [{"hour": h, "short": format_short_hour(h), "label": format_hour(h)} for h in HOURS],
        "matrix": matrix,
        "peak": {
            "day": peak_cell["day"],
            "hourLabel": peak_cell["hourLabel"],
            "count": peak_cell["count"],
            "summary": f"{peak_cell['day']} • {peak_cell['hourLabel']}",
        },
        "quietest": {
            "day": quiet_cell["day"],
            "hourLabel": quiet_cell["hourLabel"],
            "count": quiet_cell["count"],
            "summary": f"{quiet_cell['day']} • {quiet_cell['hourLabel']}",
        },
        "realRecordsProcessed": real_checkins_mapped,
    }


class RenewalPredictor:
    """
    Scikit-learn Logistic Regression model predicting whether a gym member will renew.
    Features: [attendance_30d, days_remaining, tenure_months, is_paid, plan_tier_score]
    """

    def __init__(self):
        self.scaler = StandardScaler()
        self.model = LogisticRegression(random_state=42)
        self._train_model()

    def _train_model(self):
        rng = np.random.default_rng(42)
        n_samples = 600

        attendance_30d = rng.integers(0, 26, size=n_samples)
        days_remaining = rng.integers(-20, 120, size=n_samples)
        tenure_months = rng.uniform(0.5, 24.0, size=n_samples)
        is_paid = rng.choice([0, 1], size=n_samples, p=[0.2, 0.8])
        plan_tier = rng.choice([1, 2, 3], size=n_samples, p=[0.35, 0.4, 0.25])

        X = np.column_stack([attendance_30d, days_remaining, tenure_months, is_paid, plan_tier])

        # Underlying churn/renewal log-odds (balanced around 50% renewal rate)
        logits = (
            -4.2
            + 0.22 * attendance_30d
            + 0.035 * np.clip(days_remaining, -20, 60)
            + 0.08 * tenure_months
            + 1.85 * is_paid
            + 0.35 * plan_tier
            + rng.normal(0, 0.35, size=n_samples)
        )
        probs = 1 / (1 + np.exp(-logits))
        y = (probs >= 0.5).astype(int)

        X_scaled = self.scaler.fit_transform(X)
        self.model.fit(X_scaled, y)

    def predict_member(self, m: dict) -> dict:
        att = float(m.get("attendance30d", 0))
        days_rem = float(m.get("daysRemaining", 0))
        tenure = float(m.get("tenureMonths", 1))
        is_paid = 1.0 if m.get("paymentStatus", "paid") == "paid" else 0.0

        plan_name = str(m.get("planName", "Basic")).lower()
        if "elite" in plan_name or "annual" in plan_name:
            tier = 3.0
        elif "premium" in plan_name:
            tier = 2.0
        else:
            tier = 1.0

        features = np.array([[att, days_rem, tenure, is_paid, tier]])
        features_scaled = self.scaler.transform(features)
        prob = float(self.model.predict_proba(features_scaled)[0][1])
        pct = int(round(prob * 100))

        if pct >= 70:
            risk = "Low Risk"
        elif pct >= 45:
            risk = "Moderate Risk"
        else:
            risk = "High Churn Risk"

        factors = []
        if att >= 10:
            factors.append(f"Strong gym habit ({int(att)} visits/30d)")
        elif att <= 2:
            factors.append(f"Low recent visits ({int(att)} visits/30d)")

        if is_paid == 0:
            factors.append("Pending or overdue payment")
        else:
            factors.append("Payment up to date")

        if days_rem < 0:
            factors.append(f"Expired {abs(int(days_rem))} days ago")
        elif days_rem <= 7:
            factors.append(f"Expiring in {int(days_rem)} days")

        if tenure >= 3:
            factors.append(f"Loyal member ({int(tenure)} mo tenure)")

        return {
            "memberId": m.get("id") or m.get("_id"),
            "name": m.get("name"),
            "renewalProbability": pct,
            "willRenew": pct >= 50,
            "riskLevel": risk,
            "factors": factors[:3],
        }


predictor = RenewalPredictor()
