import { useRef, useState } from 'react';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ACCEPTED_MIME_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg']);

export default function UploadComponent({ onUpload, isUploading }) {
  const fileInputRef = useRef(null);
  const [selectedFileName, setSelectedFileName] = useState('Nenhum arquivo selecionado');
  const [validationMessage, setValidationMessage] = useState('');

  const validateSelectedFile = (file) => {
    if (!file) {
      return '';
    }

    if (!ACCEPTED_MIME_TYPES.has(file.type)) {
      return 'Tipo de arquivo nao suportado. Envie PDF, PNG ou JPEG.';
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return 'Arquivo excede o tamanho maximo de 10 MB.';
    }

    return '';
  };

  const handleFileSelection = (event) => {
    const file = event.target.files?.[0];
    setSelectedFileName(file ? file.name : 'Nenhum arquivo selecionado');
    setValidationMessage(validateSelectedFile(file));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const file = fileInputRef.current?.files?.[0];

    if (!file) {
      return;
    }

    const validationError = validateSelectedFile(file);
    if (validationError) {
      setValidationMessage(validationError);
      return;
    }

    await onUpload(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      setSelectedFileName('Nenhum arquivo selecionado');
      setValidationMessage('');
    }
  };

  return (
    <section>
      <h2>Upload de documento</h2>
      <form onSubmit={handleSubmit} className="upload-form">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,image/png,image/jpeg"
          onChange={handleFileSelection}
          disabled={isUploading}
          aria-label="Selecionar arquivo"
        />
        <small className="muted-text">{selectedFileName}</small>
        {validationMessage ? <p className="message message-error">{validationMessage}</p> : null}
        <button type="submit" disabled={isUploading}>
          {isUploading ? 'Enviando...' : 'Enviar documento'}
        </button>
      </form>
    </section>
  );
}
