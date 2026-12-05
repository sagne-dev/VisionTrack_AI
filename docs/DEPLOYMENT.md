# Deployment Guide

## Local development

Run the frontend and backend as separate services during development.

- Frontend: Vite development server.
- Backend: FastAPI/Uvicorn.
- Configure the frontend API and WebSocket base URLs through environment variables.
- Configure backend allowed origins and upload limits through environment variables.

Exact commands belong in this document after they have been tested on the target environment.

## Production architecture

A production deployment requires:
- HTTPS for the web frontend.
- WSS for live WebSocket processing.
- FastAPI backend with sufficient CPU/GPU resources.
- Temporary storage for uploaded and processed video.
- Cleanup process for expired files.
- Health checks and logs.
- Narrow CORS configuration.
- Request, upload, and WebSocket message limits.

## Browser camera requirements

Modern browsers generally require a secure context for camera access, such as HTTPS, with localhost treated specially for development. Test the actual deployed origin and browser permission flow.

## Compute considerations

Do not assume a generic free hosting plan can run real-time YOLO inference. Benchmark the selected host. CPU-only deployment may work at reduced throughput; GPU availability and pricing vary by provider.

## Worker considerations

Multiple backend workers may each load a model and consume substantial memory. Plan worker count around available RAM/VRAM and concurrency. Tracker state must remain associated with the correct live session or video job.

## Environment variables

Maintain an `.env.example` containing variable names and safe placeholder values only. Never commit real secrets.

Suggested settings:
- `MODEL_PATH`
- `CONFIDENCE_THRESHOLD`
- `MAX_UPLOAD_MB`
- `MAX_VIDEO_SECONDS`
- `MAX_VIDEO_FRAMES`
- `FRONTEND_ORIGINS`
- `TEMP_MEDIA_DIR`
- `JOB_RETENTION_MINUTES`

## Release checklist

- [ ] HTTPS/WSS verified
- [ ] Camera permission verified
- [ ] CORS restricted
- [ ] Upload validation enabled
- [ ] Temporary media cleanup enabled
- [ ] Logs do not contain frame contents or secrets
- [ ] Model license checked
- [ ] Hardware benchmark recorded
- [ ] Health check monitored
- [ ] Known limitations documented
