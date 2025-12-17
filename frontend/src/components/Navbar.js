import React from "react";
import "./Navbar.css";

function Navbar({ onHomeClick, onCameraClick }) {
  return (
    <nav className="navbar">
      <div className="navbar-left">
        <div className="navbar-logo-wrap">
          <img
            src="/logo.png"
            alt="Rebel emblem"
            className="navbar-logo"
          />
        </div>
        <div className="navbar-brand-block">
          <div className="navbar-brand" aria-label="Rebel Capture by DPL">
            Rebel Capture
          </div>
          <div className="navbar-subtitle">DPL Visual Lab</div>
        </div>
      </div>
      <div className="navbar-links">
        <button className="nav-link-button" onClick={onHomeClick}>
          Home
        </button>
        <button className="nav-link-button" onClick={onCameraClick}>
          Camera
        </button>
      </div>
    </nav>
  );
}

export default Navbar;


