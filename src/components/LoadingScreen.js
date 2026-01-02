import React from 'react';

const LoadingScreen = () => {
  return (
    <div className="loading-screen">
      <div className="loading-content">
        <div className="loading-spinner">
          <div className="spinner"></div>
        </div>
        <h2>Generating Your Wrapped...</h2>
        <p>Analyzing your movie taste</p>
      </div>
      <style>{`
        .loading-screen {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(26, 26, 26, 0.95);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(5px);
        }

        .loading-content {
          text-align: center;
        }

        .loading-spinner {
          margin-bottom: 30px;
        }

        .spinner {
          width: 60px;
          height: 60px;
          border: 3px solid rgba(255, 215, 0, 0.2);
          border-top-color: #ffd700;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        .loading-content h2 {
          font-size: 1.8rem;
          color: #ffd700;
          margin-bottom: 10px;
        }

        .loading-content p {
          color: #b8b8b8;
          font-size: 1rem;
        }
      `}</style>
    </div>
  );
};

export default LoadingScreen;
