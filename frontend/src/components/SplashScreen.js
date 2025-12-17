import React from "react";
import "./SplashScreen.css";

function SplashScreen() {
  return (
    <div className="splash-screen">
      <div className="splash-logo-wrap">
        <img
          src="/logo.png"
          alt="Rebel Photo Capture branding"
          className="splash-logo-image"
        />
      </div>
      <p className="splash-tagline">Photo Capture Prototype</p>
    </div>
  );
}

export default SplashScreen;


