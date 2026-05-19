"use client";

export function AppLoadingScreen({ message = "Preparando tu panel..." }: { message?: string }) {
  return (
    <div className="app-loading-screen" role="status" aria-live="polite">
      <div className="app-loading-screen__spinner" aria-hidden="true" />
      <h1>NutriApp</h1>
      <p>{message}</p>

      <style jsx>{`
        .app-loading-screen {
          position: fixed;
          top: 50%;
          left: 50%;
          z-index: 100;
          display: flex;
          width: min(100%, var(--app-width));
          height: min(calc(100dvh - 48px), var(--app-max-height));
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          transform: translate(-50%, -50%);
          border-radius: var(--app-border-radius);
          background: linear-gradient(180deg, var(--color-primary-light), var(--color-surface));
          color: var(--color-text-primary);
          text-align: center;
          overflow: hidden;
        }
        .app-loading-screen__spinner {
          width: 32px;
          height: 32px;
          border: 3px solid rgba(61, 187, 110, 0.2);
          border-top-color: var(--color-primary);
          border-radius: 50%;
          animation: loading-spin 0.75s linear infinite;
        }
        .app-loading-screen h1 {
          margin: 4px 0 0;
          font-size: 28px;
          line-height: 1;
        }
        .app-loading-screen p {
          margin: 0;
          color: var(--color-text-secondary);
          font-size: 14px;
        }
        @media (max-width: 430px) {
          .app-loading-screen {
            width: 100%;
            height: 100dvh;
            border-radius: 0;
          }
        }
        @keyframes loading-spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
