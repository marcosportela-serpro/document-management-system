import { useCallback, useEffect, useMemo, useState } from 'react';
import UploadComponent from './components/UploadComponent.jsx';
import DocumentList from './components/DocumentList.jsx';
import { downloadDocument, listDocuments, uploadDocument } from './services/documentsApi.js';
import './App.css';

export default function App() {
  const [userId, setUserId] = useState('user-demo');
  const [documents, setDocuments] = useState([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [downloadingDocumentId, setDownloadingDocumentId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const initialUserId = 'user-demo';

  const canInteract = useMemo(() => userId.trim().length > 0, [userId]);

  const loadDocuments = useCallback(async () => {
    if (!canInteract) {
      setDocuments([]);
      return;
    }

    try {
      setIsLoadingList(true);
      setErrorMessage('');
      const response = await listDocuments(userId.trim());
      setDocuments(response.items || []);
    } catch (error) {
      setErrorMessage(error.message || 'Nao foi possivel carregar os documentos.');
    } finally {
      setIsLoadingList(false);
    }
  }, [canInteract, userId]);

  useEffect(() => {
    const loadInitialDocuments = async () => {
      try {
        setIsLoadingList(true);
        setErrorMessage('');
        const response = await listDocuments(initialUserId);
        setDocuments(response.items || []);
      } catch (error) {
        setErrorMessage(error.message || 'Nao foi possivel carregar os documentos.');
      } finally {
        setIsLoadingList(false);
      }
    };

    loadInitialDocuments();
  }, []);

  const handleUpload = async (file) => {
    if (!canInteract) {
      setErrorMessage('Informe um X-User-Id para continuar.');
      return;
    }

    try {
      setIsUploading(true);
      setErrorMessage('');
      setSuccessMessage('');
      await uploadDocument(userId.trim(), file);
      setSuccessMessage('Documento enviado com sucesso.');
      await loadDocuments();
    } catch (error) {
      setErrorMessage(error.message || 'Nao foi possivel enviar o documento.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (document) => {
    if (!canInteract) {
      setErrorMessage('Informe um X-User-Id para continuar.');
      return;
    }

    try {
      setDownloadingDocumentId(document.id);
      setErrorMessage('');
      setSuccessMessage('');
      await downloadDocument(userId.trim(), document.id, document.originalName);
      setSuccessMessage(`Download iniciado: ${document.originalName}`);
    } catch (error) {
      setErrorMessage(error.message || 'Nao foi possivel baixar o documento.');
    } finally {
      setDownloadingDocumentId('');
    }
  };

  return (
    <main className="app-shell">
      <h1 className="app-title">Document Management System</h1>

      <section className="panel">
        <div className="user-form">
          <label htmlFor="user-id">Usuario (X-User-Id)</label>
          <input
            id="user-id"
            type="text"
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
            placeholder="Informe o identificador do usuario"
          />
          <button type="button" onClick={loadDocuments} disabled={isLoadingList || !canInteract}>
            {isLoadingList ? 'Atualizando...' : 'Atualizar lista'}
          </button>
        </div>
      </section>

      {errorMessage ? <p className="message message-error">{errorMessage}</p> : null}
      {successMessage ? <p className="message message-success">{successMessage}</p> : null}

      <div className="panel">
        <UploadComponent onUpload={handleUpload} isUploading={isUploading || !canInteract} />
      </div>

      <div className="panel">
        {isLoadingList ? (
          <p className="muted-text">Carregando documentos...</p>
        ) : (
          <DocumentList
            documents={documents}
            onDownload={handleDownload}
            downloadingDocumentId={downloadingDocumentId}
          />
        )}
      </div>
    </main>
  );
}
