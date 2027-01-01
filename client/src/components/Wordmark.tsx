import { Link } from "react-router-dom";
export function Wordmark() {
  return (
    <Link to="/" className="ft-mark" aria-label="FitTrack home">
      <svg viewBox="0 0 48 40" aria-hidden="true">
        <path fill="currentColor" d="M11 3h37l-6 8H6zm2 13h24l-6 8H19l-8 13H1zm-9 0h5l-5 8H0z" />
      </svg>
      <span>FitTrack</span>
    </Link>
  );
}
