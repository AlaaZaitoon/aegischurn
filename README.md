# AegisChurn Risk & Retention Lab

> **Horus University in Egypt (HUE) · Faculty of Artificial Intelligence · Intelligent Systems (IS) Department**  
> **Course:** Machine Learning (Classification Track + Multi-Algorithm Bonus Comparison)  
> **Live Demo:** https://aegischurn-hue.vercel.app  
> **API Health Check:** https://aegischurn-api.onrender.com/api/health

A dual-dataset banking exit prediction benchmark and interactive 3D risk simulator built with **scikit-learn**, **FastAPI**, **React 19**, **Three.js / React Three Fiber**, and **GSAP ScrollTrigger**. Eight supervised classifier families are evaluated under strict fold-isolated preprocessing across two real retail and credit card banking cohorts, paired with live counterfactual explainability and a 100% offline-capable Viva presentation bundle.

<p align="center">
  <img src="docs/media/aegischurn_3d_scroll.gif" alt="AegisChurn 5-Layer 3D Bank Card Scroll Disassembly and Regional Risk Globe" width="100%" />
</p>

<p align="center">
  <img src="docs/media/aegischurn_dashboard.gif" alt="AegisChurn Live Risk Simulator, 8-Model Benchmark Hub, 4-Account Compare Modal, and US Credit Portfolio Switcher" width="100%" />
</p>

> Prefer high-resolution video? See [`docs/media/aegischurn_demo.mp4`](docs/media/aegischurn_demo.mp4) (`7.20 MB`) for the full recorded walkthrough.

---

## Key Capabilities

1. **Dual Real-World Banking Datasets (Zero Synthetic Mock Scores)**
   - **EU Retail Bank (`Churn_Modelling.csv`):** `10,000` customer accounts (`8,000` train / `2,000` holdout), `10` raw features, `0` nulls, `20.37%` exit rate.
   - **US Credit Card Portfolio (`BankChurners.csv`):** `10,127` cardholders (`8,101` train / `2,026` holdout), `19` clean behavioral features (`CLIENTNUM` and both precomputed `Naive_Bayes_Classifier_*` target-leakage columns stripped before splitting), `0` nulls, `16.07%` exit rate.
   - Instant dataset switcher in the floating navigation bar and synchronized backend `/api/*?dataset_id=...` routing.

2. **5-Layer Scroll-Driven 3D Banking Card (`Three.js` + `GSAP`)**
   - Procedural metallic bank card (`CanvasTexture` typography, brushed brass EMV chip, copper NFC antenna coil, translucent glass risk core, and rear verification plate) that disassembles along scroll depth (`#story`) and docks cleanly into the live simulator (`#simulator`) with a `180 deg` flip inspect mode.

3. **Leakage-Free 8-Algorithm ML Benchmark (Course Bonus Scope)**
   - Compares **8 classifier families** against a `DummyClassifier(strategy="most_frequent")` majority baseline using `StratifiedKFold(5)` cross-validation, fold-scoped `StandardScaler` + `OneHotEncoder`, class-imbalance balancing inside training folds only, scaling ablation (`Unscaled` vs `MinMaxScaler` vs `StandardScaler`), raw-vs-engineered feature ablation, and out-of-fold threshold calibration (`tau*`).

4. **Live Simulator, Counterfactual Explainability & 4-Account Comparison**
   - Score any custom profile across all 8 trained models simultaneously, quantify dollar **Capital at Risk**, inspect per-factor signed counterfactual impacts, apply one-click **What-If Retention Plan** levers, run batch CSV scoring (`50` holdout accounts or custom CSV upload), and compare **2 to 4 saved accounts side by side** (`A-D`).

---

## Verified ML Benchmark Results

All metrics below are computed directly on held-out `20%` stratified test splits (`benchmark_metrics.json`) using calibrated out-of-fold decision thresholds (`tau*`).

### Dataset 1: EU Retail Bank (`Churn_Modelling.csv` · `2,000` Holdout Accounts)

* **Selected Feature Set:** `raw_10` (`raw_10` 5-Fold CV AUC `0.8640` vs `engineered_15` `0.8635`)
* **Majority Baseline (`DummyClassifier`):** Accuracy `79.65%`, Precision `0.00%`, Recall `0.00%`, F1 `0.00%`, ROC-AUC `0.5000`

| Model | Family | Tuned `tau*` | Holdout ROC-AUC | Accuracy | Precision | Recall | F1-Score | Brier Score |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Gradient Boosting** *(Champion)* | Boosting Ensemble | `0.29` | **`0.8701`** | `84.15%` | `60.23%` | `65.11%` | **`62.57%`** | **`0.0987`** |
| **Random Forest** | Bagging Ensemble | `0.50` | `0.8624` | `83.25%` | `57.53%` | `67.57%` | `62.15%` | `0.1208` |
| **SVM (RBF Kernel)** | Kernel Margin | `0.33` | `0.8565` | `83.60%` | `58.53%` | `66.58%` | `62.30%` | `0.1061` |
| **Decision Tree** | Single Decision Tree | `0.27` | `0.8455` | `79.05%` | `48.96%` | `69.29%` | `57.38%` | `0.1072` |
| **K-Nearest Neighbors** | Distance-Based | `0.27` | `0.8396` | `82.35%` | `55.49%` | `67.08%` | `60.73%` | `0.1121` |
| **SGD Classifier** | Stochastic Linear SGD | `0.55` | `0.7777` | `75.35%` | `42.81%` | `62.90%` | `50.95%` | `0.1959` |
| **Logistic Regression** | Linear Classifier | `0.54` | `0.7772` | `74.30%` | `41.57%` | `64.86%` | `50.67%` | `0.1943` |
| **Ridge Linear (OLS)** | Regularized Linear Bridge | `0.23` | `0.7770` | `74.25%` | `41.48%` | `64.62%` | `50.53%` | `0.1354` |

### Dataset 2: US Credit Card Portfolio (`BankChurners.csv` · `2,026` Holdout Cards)

* **Selected Feature Set:** `engineered_24` (`raw_19` 5-Fold CV AUC `0.9895` vs `engineered_24` `0.9898`)
* **Majority Baseline (`DummyClassifier`):** Accuracy `83.96%`, Precision `0.00%`, Recall `0.00%`, F1 `0.00%`, ROC-AUC `0.5000`

| Model | Family | Tuned `tau*` | Holdout ROC-AUC | Accuracy | Precision | Recall | F1-Score | Brier Score |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Gradient Boosting** *(Champion)* | Boosting Ensemble | `0.29` | **`0.9920`** | **`96.89%`** | **`89.70%`** | **`91.08%`** | **`90.38%`** | **`0.0239`** |
| **Random Forest** | Bagging Ensemble | `0.51` | `0.9877` | `95.61%` | `84.91%` | `88.31%` | `86.58%` | `0.0341` |
| **SVM (RBF Kernel)** | Kernel Margin | `0.45` | `0.9693` | `94.57%` | `86.94%` | `77.85%` | `82.14%` | `0.0408` |
| **Decision Tree** | Single Decision Tree | `0.51` | `0.9644` | `93.19%` | `78.59%` | `79.08%` | `78.83%` | `0.0492` |
| **K-Nearest Neighbors** | Distance-Based | `0.76` | `0.9637` | `92.40%` | `75.68%` | `77.54%` | `76.60%` | `0.0832` |
| **Logistic Regression** | Linear Classifier | `0.73` | `0.9380` | `90.87%` | `72.58%` | `69.23%` | `70.87%` | `0.0925` |
| **SGD Classifier** | Stochastic Linear SGD | `0.65` | `0.9376` | `90.28%` | `67.88%` | `74.77%` | `71.16%` | `0.0872` |
| **Ridge Linear (OLS)** | Regularized Linear Bridge | `0.34` | `0.9352` | `90.97%` | `72.19%` | `71.08%` | `71.63%` | `0.0658` |

---

## Visual Tour

| 5-Layer 3D Exploded Card (`#story`) | Regional Risk 3D Globe (`#geo`) |
| :---: | :---: |
| ![Exploded 3D Bank Card Layers](docs/media/02_exploded_5_layers.png) | ![3D Risk Globe & EU Playbooks](docs/media/03_geo_globe.png) |
| **Live Simulator & Docked 3D Card (`#simulator`)** | **4-Account Side-by-Side Compare (`#history`)** |
| ![Docked Simulator and Model Switcher](docs/media/04_simulator_docked.png) | ![Multi-Account Side-by-Side Modal](docs/media/07_compare_4_accounts.png) |
| **8-Model ROC Curves & Confusion Matrix (`#benchmark`)** | **US Credit Portfolio Tier Analysis (`us_credit`)** |
| ![ROC Curves and Confusion Matrix Hub](docs/media/06_benchmark_roc.png) | ![US Credit Tier Comparison](docs/media/08_us_credit_tiers.png) |

---

## Project Architecture

```text
.
├── Churn_Modelling.csv                 # EU Retail Banking dataset (10,000 rows, 0 nulls)
├── run_viva.bat                        # One-click portable Windows launcher (auto .venv, build & free ports)
├── render.yaml                         # Render Web Service blueprint for full 8-model FastAPI backend
├── ml/
│   ├── data/BankChurners.csv           # US Credit Card portfolio dataset (10,127 rows, 0 nulls)
│   ├── dataset_specs.py                # Dataset schemas, leakage column stripping & feature rules
│   ├── pipeline_components.py          # DomainFeatureBuilder, SMOTE wrapper & ResamplingClassifierWrapper
│   ├── train_and_export.py             # 8-algorithm CV benchmark, ablation & figure generator
│   ├── build_default_scenarios.py      # Generates model-verified default presets for Part 06
│   ├── build_notebook.py               # Executes and exports Jupyter notebooks cleanly
│   ├── artifacts/                      # EU Retail (.joblib, portable JSON, metrics, 6 DPI-300 PNGs)
│   │   └── us_credit/                  # US Credit (.joblib, portable JSON, metrics, 6 DPI-300 PNGs)
│   └── notebooks/
│       ├── aegis_churn_benchmark.ipynb # Executed EU Retail course notebook (0 errors)
│       └── us_credit_benchmark.ipynb   # Executed US Credit course notebook (0 errors)
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI endpoints (/health, /metrics, /predict, /batch-score)
│   │   ├── inference.py                # Dual joblib + portable_json inference registry
│   │   ├── explainability.py           # Counterfactual factor impact & What-If intervention planner
│   │   └── schemas.py                  # Pydantic validation for EU Retail & US Credit payloads
│   ├── api/index.py                    # Serverless FastAPI entrypoint
│   ├── tests/                          # Pytest API + dual-dataset parity suite (41 tests)
│   ├── requirements.txt                # Full backend dependencies (all 8 models)
│   └── vercel.json                     # Optional Vercel Python serverless packaging
└── frontend/
    ├── src/
    │   ├── app/                        # Root layout, scroll choreography & Lenis smooth scroll
    │   ├── canvas/                     # R3F 3D Bank Card geometry, lighting & postprocessing
    │   ├── components/                 # Simulator, Geo Globe, Benchmark Hub, Compare Modal & SFX
    │   ├── config/                     # Dataset copy, benchmarks & default scenarios
    │   ├── lib/                        # Typed API client, Web Audio synthesizer & CSV batch parser
    │   └── stores/                     # Zustand reactive & transient 3D scroll state
    ├── vercel.json                     # Vercel SPA rewrite configuration
    └── .env.example                    # Frontend API URL configuration template
```

---

## Quick Start (Local & Offline Viva Mode)

### Option 1: One-Click Portable Windows Launcher (Recommended)

Double-click **`run_viva.bat`** or run from terminal:

```bat
run_viva.bat
```

On any Windows machine with Python `3.10+` and Node.js `18+`, `run_viva.bat` automatically:
1. Reuses your active Python packages or creates `.venv/` and installs `ml/requirements.txt` + `backend/requirements.txt`.
2. Verifies trained artifacts for both `eu_retail` and `us_credit` (trains automatically if missing).
3. Installs `frontend/node_modules` if missing and rebuilds `frontend/dist` only when source files changed.
4. Stops stale AegisChurn listeners on ports `8000` / `4173` (or picks clean free fallback ports), waits for `/api/health`, and launches `http://127.0.0.1:4173`.

### Option 2: Manual Developer Setup

```bash
# 1. Install Python dependencies & run full test suite (from repo root)
pip install -r ml/requirements.txt -r backend/requirements.txt
pytest backend/tests -v

# 2. (Optional) Re-train all 8 algorithms on both datasets
python ml/train_and_export.py --dataset all

# 3. Start FastAPI backend on port 8000
uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000

# 4. In a second terminal, start Vite frontend dev server on port 5173
cd frontend
npm install
npm run dev
```

---

## Cloud Deployment (`Vercel` Frontend + `Render` Full 8-Model Backend)

Deploying the frontend to **Vercel** and the FastAPI backend to **Render** keeps all **8 full `scikit-learn` `.joblib` models** active across both datasets with zero serverless wheel size limits.

1. **Deploy Backend on Render:**
   - Connect this repository to Render and apply the root [`render.yaml`](render.yaml) blueprint (`Root Directory: .`).
   - Build & start commands automatically verify/rebuild `.joblib` artifacts if the host Python minor version differs.
   - Note the public Render URL (e.g. `https://aegischurn-api.onrender.com`).

2. **Deploy Frontend on Vercel:**
   - Import the repository in Vercel and set **Root Directory** to `frontend`.
   - Add environment variable:
     ```text
     VITE_API_BASE_URL=https://aegischurn-api.onrender.com
     ```
   - Deploy (`npm run build`, output `dist`).

3. **Set Strict CORS Origin (Optional Hardening):**
   - Set `ALLOWED_ORIGINS` on Render to your final Vercel production URL (all `https://*.vercel.app` origins are also supported out of the box via `ALLOWED_ORIGIN_REGEX`).

---

## Academic Context & Disclaimer

Developed as an educational Machine Learning project for the **Intelligent Systems (IS) Department, Faculty of Artificial Intelligence, Horus University in Egypt (HUE)**. All risk estimates, dollar exposure metrics, and intervention plans are statistical predictions conditioned on historical benchmark datasets (`Churn_Modelling.csv` and `BankChurners.csv`) for academic demonstration and should not be used as sole automated financial decision-making criteria.
