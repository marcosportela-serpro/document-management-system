import { useRef, useState } from 'react';

export default function UploadComponent({ onUpload, isUploading }) {
  const fileInputRef = useRef(null);
  const [selectedFileName, setSelectedFileName] = useState('Nenhum arquivo selecionado');

  const handleFileSelection = (event) => {
    const file = event.target.files?.[0];
    setSelectedFileName(file ? file.name : 'Nenhum arquivo selecionado');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const file = fileInputRef.current?.files?.[0];

    if (!file) {
      return;
    }

    await onUpload(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      setSelectedFileName('Nenhum arquivo selecionado');
    }
  };

  return (
    <section>
      <h2>Upload de documento</h2>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.75rem', maxWidth: '32rem' }}>
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileSelection}
          disabled={isUploading}
          aria-label="Selecionar arquivo"
        />
        <small>{selectedFileName}</small>
        <button type="submit" disabled={isUploading}>
          {isUploading ? 'Enviando...' : 'Enviar documento'}
        </button>
      </form>
    </section>
  );
}
