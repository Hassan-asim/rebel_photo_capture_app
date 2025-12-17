import React from "react";
import "./LoadingScreen.css";

function LoadingScreen({ message = "Loading..." }) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="spinner" />
      <p className="loading-message">{message}</p>
    </div>
  );
}

export default LoadingScreen;


