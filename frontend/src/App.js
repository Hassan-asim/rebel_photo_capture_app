import React, { useEffect, useRef, useState } from "react";
import "./App.css";
import Navbar from "./components/Navbar";
import SplashScreen from "./components/SplashScreen";
import LoadingScreen from "./components/LoadingScreen";
import CameraCapture from "./components/CameraCapture";
import UploadConfirmation from "./components/UploadConfirmation";

const SCREENS = {
  SPLASH: "SPLASH",
  HOME: "HOME",
  CAMERA: "CAMERA",
  LOADING: "LOADING",
  PREVIEW: "PREVIEW",
  CONFIRMATION: "CONFIRMATION",
};

function App() {
  const [currentScreen, setCurrentScreen] = useState(SCREENS.SPLASH);
  const [isUploading, setIsUploading] = useState(false);
  const [mode, setMode] = useState("photo"); // "photo" | "video"
  const [capturedImage, setCapturedImage] = useState(null);
  const [uploadResult, setUploadResult] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState(null);
  const [recordedBlob, setRecordedBlob] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const watermarkImgRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setCurrentScreen(SCREENS.HOME), 2000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    // Preload watermark logo for compositing on photos
    const img = new Image();
    img.src = "/logo.png";
    img.onload = () => {
      watermarkImgRef.current = img;
    };
  }, []);

  const openCamera = async () => {
    setCurrentScreen(SCREENS.LOADING);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      setCurrentScreen(SCREENS.CAMERA);
    } catch (error) {
      console.error("Error accessing camera", error);
      setUploadResult({ status: "error", message: "Camera access denied." });
      setCurrentScreen(SCREENS.CONFIRMATION);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const captureImage = () => {
    if (!videoRef.current) return;
    const videoElement = videoRef.current;
    const canvas = document.createElement("canvas");
    // Preserve the native camera resolution so the saved image is not stretched
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

     // Draw watermark logo in bottom-right if available
    const watermarkImg = watermarkImgRef.current;
    if (watermarkImg) {
      const padding = 24;
      const targetWidth = canvas.width * 0.16;
      const scale = targetWidth / watermarkImg.width;
      const targetHeight = watermarkImg.height * scale;

      ctx.globalAlpha = 0.9;
      ctx.drawImage(
        watermarkImg,
        canvas.width - targetWidth - padding,
        canvas.height - targetHeight - padding,
        targetWidth,
        targetHeight
      );
      ctx.globalAlpha = 1;
    }

    const dataUrl = canvas.toDataURL("image/png");
    setCapturedImage(dataUrl);
    setCurrentScreen(SCREENS.PREVIEW);
  };

  const handleRetake = () => {
    setCapturedImage(null);
    if (recordedVideoUrl) {
      URL.revokeObjectURL(recordedVideoUrl);
    }
    setRecordedVideoUrl(null);
    setRecordedBlob(null);
    setUploadResult(null);
    setCurrentScreen(SCREENS.CAMERA);
  };

  const startRecording = () => {
    if (!streamRef.current || isRecording) return;

    recordedChunksRef.current = [];
    try {
      const mediaRecorder = new MediaRecorder(streamRef.current, {
        mimeType: "video/webm",
      });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        setRecordedBlob(blob);
        setRecordedVideoUrl(url);
        setCurrentScreen(SCREENS.PREVIEW);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error("Error starting recording", error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleUpload = async () => {
    if (mode === "photo" && !capturedImage) return;
    if (mode === "video" && !recordedBlob) return;
    setIsUploading(true);
    setCurrentScreen(SCREENS.LOADING);

    const apiUrl =
      process.env.REACT_APP_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

    try {
      let endpoint = "/upload";
      let body = {};

      if (mode === "photo") {
        endpoint = "/upload";
        body = { image: capturedImage };
      } else {
        endpoint = "/upload-video";
        const fileToDataUrl = (blob) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        const base64Video = await fileToDataUrl(recordedBlob);
        body = { video: base64Video };
      }

      const response = await fetch(`${apiUrl}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      setUploadResult(data);
    } catch (error) {
      console.error(error);
      setUploadResult({ status: "error", message: "Upload failed." });
    } finally {
      setIsUploading(false);
      stopCamera();
      setCurrentScreen(SCREENS.CONFIRMATION);
    }
  };

  const goHome = () => {
    stopCamera();
    setCapturedImage(null);
    if (recordedVideoUrl) {
      URL.revokeObjectURL(recordedVideoUrl);
    }
    setRecordedVideoUrl(null);
    setRecordedBlob(null);
    setUploadResult(null);
    setIsUploading(false);
    setMode("photo");
    setIsRecording(false);
    setCurrentScreen(SCREENS.HOME);
  };

  const renderContent = () => {
    switch (currentScreen) {
      case SCREENS.SPLASH:
        return <SplashScreen />;
      case SCREENS.LOADING:
        return <LoadingScreen message={isUploading ? "Uploading image..." : "Initializing camera..."} />;
      case SCREENS.HOME:
        return (
          <main className="home-screen">
            <div className="home-hero">
              <img
                src="/banner.png"
                alt="Rebel Photo Capture interface branding"
                className="home-banner"
              />
              <div>
                <h1 className="home-title">Rebel Capture by DPL</h1>
                <p className="home-subtitle">
                  Crafted at <strong>DPL</strong>, Rebel Capture lets you
                  securely capture photos and clips from your Logitech HD Pro
                  C920 and stream them into a FastAPI backend — branded with
                  the Rebel emblem.
                </p>
                <p className="home-meta">
                  Prototype prepared for demonstration by{" "}
                  <strong>Sufi Hassan Asim</strong>.
                </p>
              </div>
              <button className="primary-button" onClick={openCamera}>
                Open Camera
              </button>
            </div>
          </main>
        );
      case SCREENS.CAMERA:
        return (
          <CameraCapture
            videoRef={videoRef}
            stream={streamRef.current}
            mode={mode}
            setMode={setMode}
            isRecording={isRecording}
            onStartRecording={startRecording}
            onStopRecording={stopRecording}
            onCapture={captureImage}
            onCancel={goHome}
          />
        );
      case SCREENS.PREVIEW:
        return (
          <main className="preview-screen">
            <h2>Preview</h2>
            {mode === "photo" && capturedImage && (
              <div className="preview-frame">
                <img
                  src={capturedImage}
                  alt="Captured preview"
                  className="preview-media"
                />
              </div>
            )}
            {mode === "video" && recordedVideoUrl && (
              <div className="preview-frame">
                <video
                  src={recordedVideoUrl}
                  className="preview-media"
                  controls
                />
                <img
                  src="/logo.png"
                  alt="Rebel watermark"
                  className="preview-watermark"
                />
              </div>
            )}
            <div className="button-row">
              <button className="secondary-button" onClick={handleRetake}>
                Retake
              </button>
              <button className="primary-button" onClick={handleUpload}>
                Upload
              </button>
            </div>
          </main>
        );
      case SCREENS.CONFIRMATION:
        return (
          <UploadConfirmation
            result={uploadResult}
            onBackHome={goHome}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="app-root">
      <Navbar onHomeClick={goHome} onCameraClick={openCamera} />
      {renderContent()}
    </div>
  );
}

export default App;
