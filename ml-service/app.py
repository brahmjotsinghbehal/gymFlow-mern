import os
from flask import Flask, jsonify, request
from flask_cors import CORS
from models import compute_rush_heatmap, predictor

app = Flask(__name__)
CORS(app)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "online",
        "service": "GymFlow Python ML Microservice",
        "models": ["peak_rush_heatmap", "renewal_logistic_regression"],
    })


@app.route("/api/ml/rush-heatmap", methods=["POST"])
def rush_heatmap():
    payload = request.get_json(silent=True) or {}
    attendance = payload.get("attendance", [])
    result = compute_rush_heatmap(attendance)
    return jsonify({"success": True, "data": result})


@app.route("/api/ml/predict-renewal", methods=["POST"])
def predict_renewal():
    payload = request.get_json(silent=True) or {}

    if "members" in payload and isinstance(payload["members"], list):
        predictions = [predictor.predict_member(m) for m in payload["members"]]
        return jsonify({"success": True, "data": predictions})

    member = payload.get("member") or payload
    prediction = predictor.predict_member(member)
    return jsonify({"success": True, "data": prediction})


if __name__ == "__main__":
    port = int(os.environ.get("ML_PORT", 5001))
    print(f"GymFlow Python ML Microservice listening on http://localhost:{port}")
    app.run(host="0.0.0.0", port=port, debug=False)
