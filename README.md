# Pneumonia Detection Web App

A React + Tailwind frontend and Flask + TensorFlow backend for the existing chest X-ray classifier from `Pneumonia_Prediction_DL.ipynb`.

> Research/education demo only. This is not a diagnostic device and must not be used for medical decisions.

## 1. Export the trained model from the notebook

Run the notebook from top to bottom. Its final export cell (Cell 28 in the current notebook) saves:

```text
pneumonia_advanced_output/
├── pneumonia_classifier.keras
└── metadata.json
```

Copy the **entire** `pneumonia_advanced_output` folder into this project's `backend/` folder:

```text
backend/pneumonia_advanced_output/pneumonia_classifier.keras
backend/pneumonia_advanced_output/metadata.json
```

The `.ipynb` file itself is not loaded by the web app. The notebook trains/exports the model; Flask loads the exported `.keras` model for inference.

## 2. Backend setup

Use Python 3.10–3.12, preferably the same TensorFlow version printed by your notebook.

Windows PowerShell:

```powershell
cd backend
py -3.11 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
python app.py
```

If you use a different Python launcher, create/activate the virtual environment accordingly.

Backend runs at `http://127.0.0.1:5000`.

**Version note:** the notebook exports `requirements_run.txt` containing the exact versions from its training run. If TensorFlow/Keras model loading fails, install the versions from that file in the backend environment rather than randomly upgrading/downgrading packages.

## 3. Frontend setup

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal, usually `http://localhost:5173`.

## 4. How notebook and app connect

1. Run the notebook to train and select the model.
2. 2. The notebook's final export cell saves `pneumonia_classifier.keras` and `metadata.json`.
3. Copy those two files into `backend/pneumonia_advanced_output/`.
4. Start Flask. It loads the saved model and threshold from metadata.
5. React sends the selected X-ray as multipart form data to `POST /api/predict`.
6. Flask converts the image to RGB, resizes it to 224×224, converts pixels to float32, and calls `model.predict()`.
7. The model returns a sigmoid probability for class `PNEUMONIA` (label 1). Flask applies the notebook's validation-selected threshold and returns the predicted label and score.
8. React displays the result.

The notebook's model includes its model-specific preprocessing layers where applicable. Therefore the backend does **not** apply an extra ImageNet normalization step. It mirrors the notebook's inference function: RGB, 224×224, float32 pixel values.

## 5. API

- `GET /api/health`: reports whether the model is loaded.
- `POST /api/predict`: form field `file`; accepts PNG, JPG, JPEG, BMP.

Example response:

```json
{
  "prediction": "PNEUMONIA",
  "p_pneumonia": 0.83,
  "confidence": 83.0,
  "threshold": 0.5,
  "class_probabilities": {
    "NORMAL": 0.17,
    "PNEUMONIA": 0.83
  }
}
```

The values above are an example response shape only, not a model result.

## 6. GitHub

Do not commit datasets, virtual environments, or large model files to a public repository. Add model artifacts to `.gitignore` (already configured). If you want to distribute the app, store the model in private/restricted storage or use Git LFS if appropriate. Do not expose patient X-rays or personal health information.

```bash
git init
git add .
git commit -m "Build pneumonia detection web app"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

Before pushing, check that no X-ray images, datasets, secrets, or model artifacts are staged.

## Troubleshooting

- **Model file not found:** copy the notebook's `pneumonia_advanced_output` folder into `backend/`.
- **Model loading/deserialization error:** match the TensorFlow/Keras versions used by the notebook. The model contains a DenseNet preprocessing Lambda in the DenseNet candidate; the loader registers that function and uses `safe_mode=False` only for this locally generated trusted model.
- **CORS/network error:** ensure Flask is running on port 5000 and Vite on port 5173.
- **Model says not loaded:** read the Flask terminal error. The UI deliberately refuses to return simulated predictions.

This app is an educational demonstration, not a medical diagnosis tool.
