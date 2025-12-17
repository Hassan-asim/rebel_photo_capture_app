import React, { useEffect } from "react";
import "./CameraCapture.css";

function CameraCapture({
  videoRef,
  stream,
  mode,
  setMode,
  isRecording,
  onStartRecording,
  onStopRecording,
  onCapture,
  onCancel,
}) {
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {
        // Autoplay can fail; user interaction via capture button will start it
      });
    }
  }, [videoRef, stream]);

  return (
    <main className="camera-screen">
      <h2 className="camera-title">Capture Studio</h2>
      <p className="camera-subtitle">Switch modes and tap the shutter to snap photos or record clips.</p>
      <div className="camera-container">
        <video
          ref={videoRef}
          className="camera-video"
          autoPlay
          playsInline
          aria-label="Webcam preview"
        />
        <img
          src="/logo.png"
          alt="Rebel watermark"
          className="camera-watermark"
        />
        <div className="camera-controls">
          <div className="camera-top-bar">
            <button
              className="camera-back"
              type="button"
              onClick={onCancel}
              aria-label="Back to home"
            >
              <span className="camera-back-icon">←</span>
            </button>
            <span className="camera-top-label">Rebel Capture</span>
          </div>
          <div className="mode-toggle" aria-label="Capture mode">
            <button
              className={`mode-pill ${mode === "photo" ? "active" : ""}`}
              type="button"
              onClick={() => setMode("photo")}
            >
              Photo
            </button>
            <button
              className={`mode-pill ${mode === "video" ? "active" : ""}`}
              type="button"
              onClick={() => setMode("video")}
            >
              Video
            </button>
          </div>
          <div className="shutter-row">
            <button
              className={`shutter-button ${
                mode === "video" && isRecording ? "recording" : ""
              }`}
              type="button"
              onClick={
                mode === "photo"
                  ? onCapture
                  : isRecording
                  ? onStopRecording
                  : onStartRecording
              }
              aria-label={
                mode === "photo"
                  ? "Capture photo"
                  : isRecording
                  ? "Stop recording"
                  : "Start recording"
              }
            />
          </div>
        </div>
      </div>
    </main>
  );
}

export default CameraCapture;


