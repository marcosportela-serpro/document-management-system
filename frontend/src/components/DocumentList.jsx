import DownloadButton from './DownloadButton.jsx';

function formatDate(isoDate) {
  try {
    return new Date(isoDate).toLocaleString('pt-BR');
  } catch {
    return isoDate;
  }
}

function formatSize(sizeInBytes) {
  if (typeof sizeInBytes !== 'number') {
    return '-';
  }

  if (sizeInBytes < 1024) {
    return `${sizeInBytes} B`;
  }

  const sizeInKb = sizeInBytes / 1024;
  if (sizeInKb < 1024) {
    return `${sizeInKb.toFixed(1)} KB`;
  }

  const sizeInMb = sizeInKb / 1024;
  return `${sizeInMb.toFixed(2)} MB`;
}

export default function DocumentList({ documents, onDownload, downloadingDocumentId }) {
  return (
    <section>
      <h2>Documentos</h2>
      {documents.length === 0 ? (
        <p className="muted-text">Nenhum documento encontrado para este usuario.</p>
      ) : (
        <table className="documents-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Tipo</th>
              <th>Tamanho</th>
              <th>Upload</th>
              <th>Acao</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((document) => (
              <tr key={document.id}>
                <td>{document.originalName}</td>
                <td>{document.mimeType}</td>
                <td>{formatSize(document.size)}</td>
                <td>{formatDate(document.uploadedAt)}</td>
                <td>
                  <DownloadButton
                    isLoading={downloadingDocumentId === document.id}
                    onClick={() => onDownload(document)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
