export default function ErrorBanner({ message, onRetry }) {
  if (!message) {
    return null;
  }

  return (
    <div className="error-banner" role="alert">
      <span className="error-banner-icon" aria-hidden="true">
        ⚠
      </span>
      <p className="error-banner-text">{message}</p>
      {onRetry ? (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </div>
  );
}
