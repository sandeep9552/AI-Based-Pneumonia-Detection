from pathlib import Path
import json
import os

import numpy as np
import tensorflow as tf
from flask import Flask, jsonify, request
from flask_cors import CORS
from PIL import Image, UnidentifiedImageError
from tensorflow.keras.applications.densenet import preprocess_input as densenet_preprocess

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "pneumonia_advanced_output"
MODEL_PATH = MODEL_DIR / "pneumonia_classifier.keras"
METADATA_PATH = MODEL_DIR / "metadata.json"
IMAGE_SIZE = (224, 224)
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".bmp"}

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": ["http://localhost:5173", "http://127.0.0.1:5173"]}})
app.config["MAX_CONTENT_LENGTH"] = 12 * 1024 * 1024

model = None
metadata = {}
model_error = None


def load_artifacts():
    global model, metadata, model_error
    try:
        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                f"Model not found at {MODEL_PATH}. Run the notebook and copy "
                "pneumonia_advanced_output/pneumonia_classifier.keras into backend."
            )
        if METADATA_PATH.exists():
            metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
        else:
            metadata = {}

        # The notebook's DenseNet candidate contains a Lambda wrapping this
        # exact preprocessing function. Register it for trusted local exports.
        custom_objects = {
                            "preprocess_input": densenet_preprocess,
                            "densenet_preprocess": densenet_preprocess
                         }
        try:
            model = tf.keras.models.load_model(
                MODEL_PATH, custom_objects=custom_objects, compile=False, safe_mode=False
            )
        except TypeError:
            # Compatibility fallback for Keras versions without safe_mode arg.
            model = tf.keras.models.load_model(
                MODEL_PATH, custom_objects=custom_objects, compile=False
            )
        model_error = None
        print(f"Loaded model: {MODEL_PATH}")
    except Exception as exc:
        model = None
        model_error = str(exc)
        print(f"MODEL LOAD ERROR: {model_error}")


def preprocess_upload(file_storage):
    suffix = Path(file_storage.filename or "").suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise ValueError("Please upload a PNG, JPG, JPEG, or BMP image.")

    try:
        image = Image.open(file_storage.stream).convert("RGB")
        image = image.resize(IMAGE_SIZE, Image.Resampling.BILINEAR)
    except (UnidentifiedImageError, OSError):
        raise ValueError("The uploaded file is not a readable image.")

    # Matches the notebook's predict_xray(): RGB, 224x224, float32 [0,255].
    # Model-specific preprocessing remains inside the saved Keras model.
    array = np.asarray(image, dtype=np.float32)
    return np.expand_dims(array, axis=0)


@app.get("/api/health")
def health():
    return jsonify({
        "status": "ok" if model is not None else "model_not_loaded",
        "model_loaded": model is not None,
        "model_error": model_error,
        "selected_backbone": metadata.get("selected_backbone"),
        "image_size": metadata.get("image_size", [224, 224]),
    }), (200 if model is not None else 503)


@app.post("/api/predict")
def predict():
    if model is None:
        return jsonify({
            "error": "The trained model is not loaded.",
            "details": model_error or "Copy the exported model and metadata into backend/pneumonia_advanced_output/."
        }), 503

    if "file" not in request.files:
        return jsonify({"error": "No image was uploaded. Use the 'file' field."}), 400

    try:
        batch = preprocess_upload(request.files["file"])
        probability = float(np.asarray(model.predict(batch, verbose=0)).reshape(-1)[0])
        probability = min(max(probability, 0.0), 1.0)
        threshold = float(metadata.get("decision_threshold", 0.5))
        prediction = "PNEUMONIA" if probability >= threshold else "NORMAL"

        # Confidence is the model score for the predicted class, not a
        # clinically calibrated probability or certainty estimate.
        confidence = probability if prediction == "PNEUMONIA" else 1.0 - probability
        return jsonify({
            "prediction": prediction,
            "p_pneumonia": probability,
            "confidence": confidence * 100.0,
            "threshold": threshold,
            "class_probabilities": {
                "NORMAL": 1.0 - probability,
                "PNEUMONIA": probability
            },
            "selected_backbone": metadata.get("selected_backbone"),
            "notice": "Research/education only. Not validated for clinical diagnosis."
        })
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        app.logger.exception("Prediction failed")
        return jsonify({"error": "Prediction failed.", "details": str(exc)}), 500


@app.errorhandler(413)
def too_large(_error):
    return jsonify({"error": "Image is too large. Maximum upload size is 12 MB."}), 413


if __name__ == "__main__":
    load_artifacts()
    app.run(host="127.0.0.1", port=5000, debug=True)
