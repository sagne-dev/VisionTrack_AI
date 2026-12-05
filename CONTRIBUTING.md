# Contributing to VisionTrack AI

## Development principles

- Keep detection, tracking, video I/O, API transport, and UI concerns separate.
- Prefer small, reviewable changes.
- Add tests for bug fixes and new behavior.
- Do not claim features are complete until verified.
- Keep documentation synchronized with implementation.

## Branching

Use descriptive branches, for example:
- `feature/yolo-detection`
- `feature/deep-sort-tracking`
- `feature/live-websocket`
- `fix/video-upload-validation`
- `docs/api-contract`

## Commit messages

Use concise imperative messages:
- `feat: add YOLO detection service`
- `feat: add per-session Deep SORT tracking`
- `fix: clean up tracker on disconnect`
- `test: cover malformed video uploads`
- `docs: document WebSocket messages`

## Pull request checklist

- [ ] Scope is focused.
- [ ] Tests added or updated.
- [ ] Tests run and results reported.
- [ ] Documentation updated.
- [ ] No secrets or large media files included.
- [ ] Privacy and upload handling considered.
- [ ] No unverified performance claims.
