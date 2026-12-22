# AegisChurn Risk & Retention Lab

<p align="left">
  <a href="https://aegischurn-hue.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-Vercel-0A0A0A?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo on Vercel" /></a>
  <a href="https://aegischurn-api.onrender.com/api/health"><img src="https://img.shields.io/badge/API_Health-Render-46E3B7?style=for-the-badge&logo=render&logoColor=000000" alt="FastAPI Health on Render" /></a>
  <a href="https://www.canva.com/d/rj5M_7FywTDRm-e"><img src="https://img.shields.io/badge/Presentation-17_Canva_Slides-00C4CC?style=for-the-badge&logo=canva&logoColor=white" alt="Canva 17-Slide Deck" /></a>
  <a href="backend/tests"><img src="https://img.shields.io/badge/Pytest-41_Passed-2EA043?style=for-the-badge&logo=pytest&logoColor=white" alt="41 Pytest Tests Passing" /></a>
  <a href="#verified-ml-benchmark-results"><img src="https://img.shields.io/badge/EU_ROC--AUC-0.8701-D8B979?style=for-the-badge" alt="EU Champion ROC-AUC 0.8701" /></a>
  <a href="#verified-ml-benchmark-results"><img src="https://img.shields.io/badge/US_ROC--AUC-0.9920-D8B979?style=for-the-badge" alt="US Champion ROC-AUC 0.9920" /></a>
</p>

<p align="left">
  <img src="https://img.shields.io/badge/Python-3-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3" />
  <img src="https://img.shields.io/badge/scikit--learn-1.5%2B-F7931E?style=flat-square&logo=scikitlearn&logoColor=white" alt="scikit-learn" />
  <img src="https://img.shields.io/badge/FastAPI-0.115%2B-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Pydantic-v2.9%2B-E92063?style=flat-square&logo=pydantic&logoColor=white" alt="Pydantic v2" />
  <img src="https://img.shields.io/badge/React-19.3-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8" />
  <img src="https://img.shields.io/badge/Three.js-0.187-000000?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/GSAP-3.15-88CE02?style=flat-square&logo=greensock&logoColor=white" alt="GSAP 3.15" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Zustand-5.1-443E38?style=flat-square" alt="Zustand 5.1" />
</p>

> **Horus University in Egypt (HUE) · Faculty of Artificial Intelligence · Intelligent Systems (IS) Department**  
> **Course:** Machine Learning (Classification Track + Multi-Algorithm Bonus Comparison)  
> **Live Demo:** https://aegischurn-hue.vercel.app  
> **API Health Check:** https://aegischurn-api.onrender.com/api/health  
> **Presentation Deck:** [Canva 17-Slide Animated Presentation](https://www.canva.com/d/rj5M_7FywTDRm-e)  
> **Study Bundle:** [`ml/notebooks/bank_churn_training.ipynb`](ml/notebooks/bank_churn_training.ipynb) (`38` cells) · [`ml/notebooks/bank_churn_training_guide.pdf`](ml/notebooks/bank_churn_training_guide.pdf) (`1.38 MB` Arabic/English walkthrough)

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

| Hero 3D Vault Card (`#hero`) | 5-Layer 3D Exploded Card (`#story`) |
| :---: | :---: |
| ![Hero 3D Bank Card](docs/media/01_hero_3d_card.png) | ![Exploded 3D Bank Card Layers](docs/media/02_exploded_5_layers.png) |
| **Regional Risk 3D Globe (`#geo`)** | **Live Simulator & Docked 3D Card (`#simulator`)** |
| ![3D Risk Globe & EU Playbooks](docs/media/03_geo_globe.png) | ![Docked Simulator and Model Switcher](docs/media/04_simulator_docked.png) |
| **Factor Impacts & What-If Plans (`#simulator`)** | **8-Model ROC Curves & Confusion Matrix (`#benchmark`)** |
| ![Factor Impacts and Retention Actions](docs/media/05_what_if_factors.png) | ![ROC Curves and Confusion Matrix Hub](docs/media/06_benchmark_roc.png) |
| **Multi-Account Side-by-Side Compare (`#history`)** | **US Credit Portfolio Tier Analysis (`us_credit`)** |
| ![Multi-Account Side-by-Side Modal](docs/media/07_compare_4_accounts.png) | ![US Credit Tier Comparison](docs/media/08_us_credit_tiers.png) |

---

## Tech Stack & ML Skills

| Domain | Technologies & Libraries | Applied Skills & Engineering Patterns |
| :--- | :--- | :--- |
| **Machine Learning & Data** | `scikit-learn >=1.5`, `pandas >=2.2`, `numpy >=2.0`, `joblib >=1.4`, `matplotlib >=3.9`, `seaborn >=0.13` | 8 classifier families (`LogisticRegression`, `SGDClassifier`, `RidgeClassifier`, `KNeighborsClassifier`, `DecisionTreeClassifier`, `SVC`, `RandomForestClassifier`, `GradientBoostingClassifier`), fold-isolated `ColumnTransformer`, 5-fold `StratifiedKFold`, `GridSearchCV`, `DummyClassifier` baseline, scaling & feature ablation, `SMOTE`/class-weight evaluation, OOF F1 threshold tuning |
| **Backend & API** | `FastAPI >=0.115`, `uvicorn >=0.34`, `pydantic >=2.9`, `httpx >=0.28`, `pytest >=8.0` (`41 passed`) | Dual-dataset `ModelRegistry`, schema-typed single & batch inference (`PredictRequest`, `CreditPredictRequest`), counterfactual perturbation explainability & ROI sizing, CORS Vercel regex support, Vercel serverless handler (`backend/api/index.py`) |
| **3D Graphics & Motion** | `React 19.3`, `TypeScript 5.8`, `Three.js 0.187`, `@react-three/fiber 9.8`, `@react-three/drei 10.7`, `@react-three/postprocessing 3.2`, `cobe 2.2` | Scroll-driven 5-layer hardware card disassembly (`GSAP 3.15 ScrollTrigger`), custom GLSL holographic foil & iridescent rim shaders, `Lenis 1.3` smooth scrolling, `Framer Motion 15`, synthesized Web Audio API SFX, adaptive WebGL fallback |
| **State, Styling & UX** | `Zustand 5.1`, `Tailwind CSS v4.3`, `Vite` (`@vitejs/plugin-react 6.3`) | Live dual-dataset switching (`eu_retail` / `us_credit`), 12-slot saved account vault with multi-account side-by-side matrix, client CSV batch scoring, offline portable JSON scoring fallback |
| **Cloud & Tooling** | `Vercel`, `Render`, `Jupyter Notebook`, Windows Batch (`run_viva.bat`) | Split cloud architecture (Vercel SPA + Render full-model blueprint via `render.yaml`), automated zero-error notebook execution (`ml/build_notebook.py`), one-click local Viva launcher |

---

## FastAPI Endpoints

> Base URL (Local): `http://localhost:8000` · Production: `https://aegischurn-api.onrender.com`

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health?dataset_id=eu_retail\|us_credit` | Reports loaded models, `inference_mode`, available datasets, and `champion_model_id`. |
| `GET` | `/api/metrics?dataset_id=eu_retail\|us_credit` | Streams dataset `benchmark_metrics.json` (CV scores, tuned test metrics, ROC points, ablations) with `Cache-Control: no-cache`. |
| `GET` | `/api/cohort-sample?dataset_id=eu_retail\|us_credit` | Returns the 50 held-out test accounts from `test_cohort.json` for cohort evaluation. |
| `POST` | `/api/predict` | Scores one customer on `eu_retail` or `us_credit`, returning churn probability, threshold decision, 8-model consensus, factor impacts, USD exposure, and counterfactual retention actions. |
| `POST` | `/api/batch-score` | Vectorized scoring (`1..200` uploaded accounts or `use_test_cohort: true`) returning portfolio capital at risk, retention cost, recoverable capital, ROI multiple, and batch accuracy/recall when labeled. |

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
│       ├── aegis_churn_benchmark.ipynb    # Executed EU Retail course notebook (0 errors)
│       ├── us_credit_benchmark.ipynb      # Executed US Credit course notebook (0 errors)
│       ├── bank_churn_training.ipynb      # Course-aligned simplified 8-model walkthrough (38 cells)
│       └── bank_churn_training_guide.pdf  # Bilingual Arabic/English line-by-line study guide (1.38 MB)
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

## Presentation, Study Guides & Project Team

| Resource | Description | Link |
| :--- | :--- | :--- |
| **Canva Presentation Deck** | 17-slide animated presentation designed with live AegisChurn visuals & plain-language ML walkthroughs | [Open on Canva](https://www.canva.com/d/rj5M_7FywTDRm-e) |
| **Course-Aligned Notebook** | Simplified 8-algorithm scikit-learn walkthrough aligned with lab sections (`38` executed cells) | [`ml/notebooks/bank_churn_training.ipynb`](ml/notebooks/bank_churn_training.ipynb) |
| **Arabic Line-by-Line Study Guide** | Bilingual Arabic/English PDF explaining every function, split, scaler, metric, and algorithm | [`ml/notebooks/bank_churn_training_guide.pdf`](ml/notebooks/bank_churn_training_guide.pdf) |
| **Full Benchmark Notebooks** | Complete 5-fold CV, ablation, scaling, imbalance & figure generation notebooks | [`aegis_churn_benchmark.ipynb`](ml/notebooks/aegis_churn_benchmark.ipynb) · [`us_credit_benchmark.ipynb`](ml/notebooks/us_credit_benchmark.ipynb) |

### Project Team · HUE Faculty of AI · Intelligent Systems (IS)

| Student Name | HUE ID | Focus Areas |
| :--- | :---: | :--- |
| **Alaa Abdelmagid** | `8241626` | System architecture, dual-dataset ML pipeline, anti-leakage design, simulator & 3D experience |
| **Abdullah Elbadry** | `8241629` | Exploratory analysis, preprocessing (`ColumnTransformer`, `StandardScaler`, `OneHotEncoder`), regional & tier risk insights |
| **Abdulsalam Salim** | `8241597` | Linear, margin & neighborhood baselines (`LogisticRegression`, `SGD`, `Ridge`, `KNN`, `SVC`) & scaling ablation |
| **Karim Amr** | `8241368` | Tree & ensemble models (`DecisionTree`, `RandomForest`, `GradientBoosting`), 5-fold CV & OOF threshold tuning |
| **Omar Abdelghany** | `8241592` | Explainability, counterfactual retention actions, batch ROI analysis & multi-account comparison |

---

## Academic Context & Disclaimer

Developed as an educational Machine Learning project for the **Intelligent Systems (IS) Department, Faculty of Artificial Intelligence, Horus University in Egypt (HUE)**. All risk estimates, dollar exposure metrics, and intervention plans are statistical predictions conditioned on historical benchmark datasets (`Churn_Modelling.csv` and `BankChurners.csv`) for academic demonstration and should not be used as sole automated financial decision-making criteria.
