# VisionTrack AI

**Real-Time Object Detection and Tracking Web Application**

VisionTrack AI is a full-stack computer-vision application for detecting and tracking multiple objects in live webcam streams and uploaded videos. It uses a React/TypeScript frontend and a Python/FastAPI backend powered by YOLO, OpenCV, PyTorch, and Deep SORT.

> Internship alignment: CodeAlpha Artificial Intelligence Task 4 — Object Detection and Tracking.

## Core capabilities

- Live webcam object detection through the browser.
- Uploaded-video analysis.
- Object classes, confidence scores, bounding boxes, and tracking IDs.
- Multi-object tracking across consecutive frames.
- Live metrics such as FPS, inference time, and active tracks.
- Processed-video export for uploaded videos.
- Configurable confidence threshold and class filters.

## Architecture

```text
React + TypeScript browser app
  ├── Browser webcam permission and frame capture
  ├── Dashboard, controls, and analytics
  └── REST + WebSocket communication
             |
             v
FastAPI backend
  ├── REST endpoints for health, settings, and video jobs
  ├── WebSocket endpoint for live frames
  └── Session/job management
             |
             v
Python computer-vision engine
  ├── OpenCV frame handling
  ├── YOLO object detection
  ├── Deep SORT multi-object tracking
  └── Annotation and metrics
```

## Technology choices

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI, Uvicorn |
| Detection | Ultralytics YOLO, PyTorch |
| Tracking | `deep-sort-realtime` |
| Video processing | OpenCV |
| Data processing | NumPy |
| Frontend tests | Vitest, React Testing Library |
| Backend tests | Pytest, HTTPX |
| Version control | Git, GitHub |

Keep package versions compatible. Install and test dependencies in a virtual environment; do not blindly upgrade a working environment.

## Repository layout

```text
visiontrack-ai/
├── frontend/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── services/
│   │   ├── schemas/
│   │   └── main.py
│   ├── tests/
│   └── requirements.txt
├── docs/
├── scripts/
├── .gitignore
├── .env.example
├── README.md
├── ROADMAP.md
├── TASKS.md
├── CONTRIBUTING.md
└── PROMPT.md
```

## Getting started

Verified local setup (Windows 11, Python `3.13.12`, Node `v24.18.1`):

1. **Backend setup (PowerShell):**
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```
2. **Frontend setup (in a separate terminal):**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
3. **Open the application:**
   - Dashboard UI: `http://localhost:5173`
   - FastAPI Swagger UI: `http://127.0.0.1:8000/docs`
   - Grant browser webcam permission only after clicking **Start Camera** in Live mode.
4. **Run tests & CPU benchmark:**
   - Backend unit/API/WebSocket tests: `backend\.venv\Scripts\python.exe -m pytest -v -m "not integration" backend\tests`
   - Backend real-model integration test: `backend\.venv\Scripts\python.exe -m pytest -v -m integration backend\tests`
   - Frontend lint, tests, and build: `npm --prefix frontend run lint`, `npm --prefix frontend test`, `npm --prefix frontend run build`
   - CPU stage-profiling benchmark: `backend\.venv\Scripts\python.exe scripts\benchmark_cpu.py`

## Privacy and safety

- Webcam access must require explicit browser permission and a user-initiated start action.
- Provide a clear stop-camera control.
- Do not store webcam frames by default.
- Do not implement facial recognition or identify people.
- Enforce upload size, file type, duration, and processing limits.
- Delete temporary uploads and generated files according to documented retention rules.
- Do not expose secrets, model paths, or internal server details to the browser.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Roadmap](ROADMAP.md)
- [Development tasks](TASKS.md)
- [API contract](docs/API.md)
- [Model card](docs/MODEL_CARD.md)
- [Dataset and evaluation](docs/DATASET.md)
- [Testing strategy](docs/TESTING.md)
- [Privacy and security](docs/PRIVACY.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Contributing](CONTRIBUTING.md)
- [Master build prompt](PROMPT.md)

## Limitations

Detection quality depends on the model, input resolution, lighting, camera angle, occlusion, and hardware. Tracking IDs are temporary within a tracking session and are not real-world identities. Do not claim accuracy or performance figures unless they have been measured and documented.
