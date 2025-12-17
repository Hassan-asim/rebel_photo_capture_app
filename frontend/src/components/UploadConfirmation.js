import React from "react";
import "./UploadConfirmation.css";

function UploadConfirmation({ result, onBackHome }) {
  const isSuccess = result && result.status === "success";

  return (
    <main className="confirmation-screen">
      <div className="confirmation-card">
        <div className="coffee-anim" aria-hidden="true">
          <div className="coffee-cup">
            <div className="coffee-liquid" />
          </div>
          <div className="coffee-steam coffee-steam-1" />
          <div className="coffee-steam coffee-steam-2" />
          <div className="coffee-steam coffee-steam-3" />
        </div>
        <h2 className="confirmation-title">
          {isSuccess ? "All set! ☕" : "Hmm, something spilled…"}
        </h2>
        {isSuccess ? (
          <p className="confirmation-message">
            Your capture has been safely stored on the server as{" "}
            <strong>{result.filename}</strong>. Take another sip and capture
            more.
          </p>
        ) : (
          <p className="confirmation-message error">
            {result?.message || "Something went wrong during upload."}
          </p>
        )}
        <button className="primary-button" onClick={onBackHome}>
          Back to Home
        </button>
      </div>
    </main>
  );
}

export default UploadConfirmation;


