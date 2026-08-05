export default function DownloadButton({ onClick, isLoading }) {
  return (
    <button type="button" onClick={onClick} disabled={isLoading}>
      {isLoading ? 'Baixando...' : 'Download'}
    </button>
  );
}
