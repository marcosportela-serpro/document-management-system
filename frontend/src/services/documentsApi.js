const API_PREFIX = '/api';

async function parseErrorResponse(response) {
  let message = 'Erro inesperado na API.';

  try {
    const payload = await response.json();
    if (payload && payload.message) {
      message = payload.message;
    }
  } catch {
    // Mantem a mensagem padrao quando a API nao retorna JSON.
  }

  const error = new Error(message);
  error.status = response.status;
  throw error;
}

async function fetchJson(path, { method = 'GET', userId, body } = {}) {
  const response = await fetch(`${API_PREFIX}${path}`, {
    method,
    headers: {
      'X-User-Id': userId,
    },
    body,
  });

  if (!response.ok) {
    return parseErrorResponse(response);
  }

  return response.json();
}

export async function listDocuments(userId) {
  return fetchJson('/documents', { userId });
}

export async function uploadDocument(userId, file) {
  const formData = new FormData();
  formData.append('file', file);

  return fetchJson('/upload', {
    method: 'POST',
    userId,
    body: formData,
  });
}

export async function downloadDocument(userId, documentId, originalName) {
  const response = await fetch(`${API_PREFIX}/documents/${documentId}/download`, {
    headers: {
      'X-User-Id': userId,
    },
  });

  if (!response.ok) {
    return parseErrorResponse(response);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = originalName || 'documento';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
