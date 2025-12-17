from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import base64
import os
from datetime import datetime


BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".."))
IMAGES_DIR = os.path.join(BASE_DIR, "images")
VIDEOS_DIR = os.path.join(BASE_DIR, "videos")
os.makedirs(IMAGES_DIR, exist_ok=True)
os.makedirs(VIDEOS_DIR, exist_ok=True)


class ImagePayload(BaseModel):
    image: str


class VideoPayload(BaseModel):
    video: str


app = FastAPI(title="Rebel Photo Capture Backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


@app.post("/upload")
async def upload_image(payload: ImagePayload):
    """
    Accept a Base64 image string and save it to the images directory.
    """
    try:
        if "," in payload.image:
            image_data = payload.image.split(",", 1)[1]
        else:
            image_data = payload.image

        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        filename = f"capture_{timestamp}.png"
        file_path = os.path.join(IMAGES_DIR, filename)

        with open(file_path, "wb") as f:
            f.write(base64.b64decode(image_data))

        return {"status": "success", "filename": filename}
    except Exception as e:
        return {"status": "error", "message": str(e)}


@app.post("/upload-video")
async def upload_video(payload: VideoPayload):
    """
    Accept a Base64 video string and save it to the videos directory.
    Expected format: data:video/webm;base64,<BASE64_DATA>
    """
    try:
      # Strip data URL prefix if present
        if "," in payload.video:
            video_data = payload.video.split(",", 1)[1]
        else:
            video_data = payload.video

        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        filename = f"clip_{timestamp}.webm"
        file_path = os.path.join(VIDEOS_DIR, filename)

        with open(file_path, "wb") as f:
            f.write(base64.b64decode(video_data))

        return {"status": "success", "filename": filename}
    except Exception as e:
        return {"status": "error", "message": str(e)}


