## Rebel Capture – DPL Webcam Prototype

Rebel Capture is a simplified but fully functional webcam capture prototype built at **DPL**.  
It provides a smooth, branded experience for:

- Capturing **photos** from a Logitech HD Pro C920 (or any webcam)
- Recording **short video clips**
- Applying a **Rebel logo watermark** to photos (baked into the image)
- Uploading both photos and videos to a **FastAPI backend**
- Saving assets on disk in separate `images/` and `videos/` folders

The whole stack is designed to be:

- **Trunk-based** – development happens on the `main` branch
- **Docker-ready** – backend and frontend each have Docker support (compose wiring can be added later)
- **Portable** – runs locally on Windows with minimal setup

---

## 1. High-Level Architecture

- **Frontend**
  - React (Create React App, functional components, hooks)
  - Camera UX:
    - Splash → Home → Camera → Preview → Confirmation
    - Live webcam feed with **Photo / Video** toggle
    - Big shutter button for capture/record
    - Branded UI with Rebel emblem and DPL context
  - Capture features:
    - **Photos**: `MediaDevices.getUserMedia` → `<video>` → `<canvas>` → Base64 PNG
    - **Videos**: `MediaRecorder` on the same stream → WebM blob → Base64
    - Watermark: `logo.png` baked into photo images at bottom-right

- **Backend**
  - FastAPI app in `backend/app/main.py`
  - Endpoints:
    - `GET /health` – health check
    - `POST /upload` – Base64 image upload, saved as PNG into `images/`
    - `POST /upload-video` – Base64 video upload, saved as WebM into `videos/`
  - Uses:
    - `pydantic` for request models
    - `base64` + `datetime` for decoding and filename timestamps
    - `uvicorn` for ASGI server

- **Storage Layout**
  - `images/` – all captured photos, filenames like `capture_YYYYMMDDHHMMSS.png`
  - `videos/` – all recorded clips, filenames like `clip_YYYYMMDDHHMMSS.webm`

---

## 2. Backend – FastAPI Details

### 2.1. Project Layout (Backend)

- `backend/`
  - `app/`
    - `main.py` – FastAPI application, endpoints, and CORS
  - `requirements.txt` – Python dependencies
  - `Dockerfile` – container image for the backend
  - `../images/` – created automatically if missing
  - `../videos/` – created automatically if missing

### 2.2. Key Dependencies

`backend/requirements.txt`:

- `fastapi` – web framework
- `uvicorn[standard]` – ASGI server

These are installed via `pip` (see run instructions below).

### 2.3. CORS

The backend enables permissive CORS to make local frontend development straightforward:

- Allows all origins (`*`), methods, and headers
- Suitable for prototyping; can be restricted later for production

### 2.4. Endpoints

#### `GET /health`

Simple health check to confirm backend is running:

- **Request:** no body
- **Response:** JSON
  - `{ "status": "healthy" }`

Used for:

- Smoke checks in browser: `http://localhost:8000/health`
- Basic readiness checks during development

#### `POST /upload` – Image Upload

Accepts a **Base64-encoded PNG/JPEG** image string and writes it to disk.

- **Request body (JSON):**

  ```json
  {
    "image": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
  }
  ```

  - The value may contain a full data URL prefix (`data:image/...;base64,`), which is automatically stripped on the server.

- **Server behaviour:**
  1. Strips optional data URL header if present.
  2. Decodes the remaining Base64 payload.
  3. Constructs a timestamped filename, e.g. `capture_20251217124500.png`.
  4. Writes bytes into `images/<filename>`.

- **Response (success):**

  ```json
  {
    "status": "success",
    "filename": "capture_20251217124500.png"
  }
  ```

- **Response (error):**

  ```json
  {
    "status": "error",
    "message": "error details..."
  }
  ```

#### `POST /upload-video` – Video Upload

Accepts a **Base64-encoded WebM** video string and writes it to disk.

- **Request body (JSON):**

  ```json
  {
    "video": "data:video/webm;base64,GkXfo0AgQoaBAUL5..."
  }
  ```

- **Server behaviour:**
  1. Strips optional `data:video/webm;base64,` prefix if present.
  2. Decodes Base64 to bytes.
  3. Generates a timestamped filename, e.g. `clip_20251217124813.webm`.
  4. Writes bytes into `videos/<filename>`.

- **Response (success):**

  ```json
  {
    "status": "success",
    "filename": "clip_20251217124813.webm"
  }
  ```

- **Response (error):**

  ```json
  {
    "status": "error",
    "message": "error details..."
  }
  ```

---

## 3. Frontend – Feature Overview

> The frontend lives under `frontend/` and is built with React (Create React App).

### 3.1. Screen Flow

The core app (`src/App.js`) orchestrates a simple state machine:

1. **Splash**
   - Quick Rebel / DPL splash with logo and tagline.
2. **Home**
   - Centered hero section:
     - Banner image (`banner.png`)
     - Gradient “Rebel Capture by DPL” title
     - Short description of what the app does
     - `Open Camera` button
3. **Camera**
   - Full camera “Capture Studio” experience:
     - Live webcam feed
     - Rebel watermark overlay in bottom-right (UI only)
     - Top-left back arrow to return home
     - Bottom overlay:
       - **Photo / Video** toggle pills
       - Large round shutter button (tap to capture / record)
4. **Preview**
   - Shows **either**:
     - Captured photo (with baked-in logo), or
     - Recorded video (with UI watermark overlay)
   - Crop-free display (no stretching; aspect ratio preserved)
   - Buttons:
     - `Retake` – go back to camera
     - `Upload` – POST to backend (`/upload` or `/upload-video`)
5. **Confirmation**
   - Card with:
     - Animated coffee cup (steaming)
     - Status text (success or error)
     - Saved filename (for success)
     - `Back to Home` button

### 3.2. Image Capture & Watermarking

- The camera screen uses `navigator.mediaDevices.getUserMedia({ video: true })` to request webcam access.
- Once the user accepts:
  - The video stream is bound to a `<video>` element via `videoRef.current.srcObject`.
- On capture:
  - A `<canvas>` is created.
  - The current video frame is drawn.
  - The Rebel logo (`/logo.png`) is composited in the bottom-right corner on the canvas.
  - `canvas.toDataURL("image/png")` generates a Base64 PNG string.
  - This Base64 string is stored in state and sent to the backend on upload.

Important: the **logo is baked into the photo** file itself, ensuring downloaded images are always branded.

### 3.3. Video Recording

- The same webcam stream is passed into the **MediaRecorder** API:
  - Data chunks are collected as they arrive (`ondataavailable`).
  - When recording stops, chunks are combined into a single WebM `Blob`.
  - A preview URL is generated via `URL.createObjectURL(blob)`.
  - Before upload, the blob is converted to a Base64 data URL using `FileReader`.
  - That Base64 data URL is sent to `/upload-video`.

Videos do **not** have the watermark baked into the file; the logo appears as an overlay in the preview UI only.

---

## 4. Running the App Locally (No Docker)

You’ll typically run the **backend** on port `8000` and the **frontend** on port `3000`.

### 4.1. Prerequisites

- **Python 3.11+** installed and on your PATH
- **Node.js 18+** and **npm**
- On Windows, use `python` or `py` consistently in commands below.

### 4.2. Start the Backend (FastAPI)

From the project root:

```bash
cd backend

# Install backend dependencies
python -m pip install -r requirements.txt
# or
py -m pip install -r requirements.txt

# Run the FastAPI app with uvicorn
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
# or
py -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Sanity check:

- Open `http://localhost:8000/health` in a browser.
- You should see: `{"status":"healthy"}`.

Images and videos will be saved into:

- `images/` – PNGs
- `videos/` – WebM clips

### 4.3. Start the Frontend (React)

In a **separate terminal**, from the project root:

```bash
cd frontend

# Install frontend dependencies (first time only)
npm install

# Start the dev server
npm start
```

Open:

- `http://localhost:3000` – main UI

> Note: camera and microphone access only work on **`http://localhost`** / `http://127.0.0.1` or HTTPS.  
> If you open the app via a LAN IP (e.g. `http://192.168.x.x:3000`), Chrome may block camera unless you treat the origin as secure.

#### LAN Access for a Teammate (TO)

If someone else needs to access the app from another machine on the network:

- They can open `http://YOUR_LOCAL_IP:3000`.
- Browsers will likely block camera on plain HTTP IP origins.

For demos:

- Either:
  - Use Chrome flag: `chrome://flags/#unsafely-treat-insecure-origin-as-secure` and add  
    `http://YOUR_LOCAL_IP:3000`, or
  - Serve the app over HTTPS via a reverse proxy (nginx, Caddy, etc.).

---

## 5. Running via Docker (Backend)

The backend includes a `Dockerfile` so it can be containerized.

From project root:

```bash
cd backend

docker build -t rebel-capture-backend .

docker run --rm -it -p 8000:8000 rebel-capture-backend
```

Then:

- Backend health: `http://localhost:8000/health`
- Frontend (still via `npm start` in `frontend/`) can talk to this container on `http://localhost:8000`.

> A `docker-compose.yml` can be added later to orchestrate both frontend and backend together.

---

## 6. Trunk-Based Development Notes

- The Git repository is initialized with:
  - Default branch: `main` (trunk)
- Typical workflow:
  1. Make incremental changes directly on `main`.
  2. Commit with small, descriptive messages (e.g. `feat: add video recording support`).
  3. Push to GitHub:

     ```bash
     git add .
     git commit -m "feat: initial webcam capture prototype with FastAPI backend"
     git push origin main
     ```

- For production teams:
  - Trunk-based development can be extended with short-lived feature branches and PRs that merge back into `main` frequently.

---

## 7. Known Limitations / Next Steps

- **Security & Validation**
  - No explicit file size limit on uploads yet.
  - No auth; this is intended as an internal prototype.
  - CORS is wide open (suitable for local, not production).

- **Video Watermarking**
  - Logo is UI-only on videos; if required, server-side transcoding could be added to bake in a watermark.

- **Configuration**
  - Frontend uses `REACT_APP_API_URL` (if present) to talk to the backend; otherwise defaults to `http://localhost:8000`.

---

## 8. Credits

- **Company:** DPL  
- **Prototype:** Rebel Capture (Rebel emblem as the visual theme)  
- **Author:** Sufi Hassan Asim

This README documents the current prototype state and is meant to support local demos, technical reviews, and future extension work (e.g., auth, dashboards, cloud storage, CI/CD, etc.).


