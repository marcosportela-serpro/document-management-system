const { test } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');

let server;
let baseUrl;

test.before(() => {
  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(() => {
  server.close();
});

async function uploadDocument({ userId, filename = 'sample.pdf', content = '%PDF-1.4 test', mimeType = 'application/pdf' }) {
  const form = new FormData();
  form.append('file', new File([content], filename, { type: mimeType }));

  return fetch(`${baseUrl}/upload`, {
    method: 'POST',
    headers: {
      'X-User-Id': userId,
    },
    body: form,
  });
}

// Teste de fumaça do seed: garante que o app Express foi exportado.
// Novos testes serão adicionados durante os Steps 2, 6 e 7 com auxílio do Copilot.
test('o app backend é exportado', () => {
  assert.ok(app, 'o app deve estar definido');
  assert.strictEqual(typeof app, 'function', 'o app Express deve ser uma função');
});

test('GET /health retorna status ok', async () => {
  const response = await fetch(`${baseUrl}/health`);

  assert.strictEqual(response.status, 200);
  const payload = await response.json();
  assert.deepStrictEqual(payload, { status: 'ok' });
});

test('POST /upload exige X-User-Id', async () => {
  const form = new FormData();
  form.append('file', new File(['%PDF-1.4 sem header'], 'no-user.pdf', { type: 'application/pdf' }));

  const response = await fetch(`${baseUrl}/upload`, {
    method: 'POST',
    body: form,
  });

  assert.strictEqual(response.status, 400);
  const payload = await response.json();
  assert.strictEqual(payload.error, 'missing_user_id');
});

test('POST /upload exige arquivo', async () => {
  const form = new FormData();

  const response = await fetch(`${baseUrl}/upload`, {
    method: 'POST',
    headers: {
      'X-User-Id': `user-${Date.now()}`,
    },
    body: form,
  });

  assert.strictEqual(response.status, 400);
  const payload = await response.json();
  assert.strictEqual(payload.error, 'missing_file');
});

test('POST /upload bloqueia conteudo sem assinatura valida', async () => {
  const response = await uploadDocument({
    userId: `user-${Date.now()}`,
    filename: 'arquivo-falso.pdf',
    content: 'arquivo sem assinatura de PDF',
    mimeType: 'application/pdf',
  });

  assert.strictEqual(response.status, 415);
  const payload = await response.json();
  assert.strictEqual(payload.error, 'unsupported_media_type');
});

test('POST /upload bloqueia divergencia entre mime e assinatura', async () => {
  const response = await uploadDocument({
    userId: `user-${Date.now()}`,
    filename: 'conteudo-pdf-com-mime-jpeg.jpg',
    content: '%PDF-1.4 conteudo real de PDF',
    mimeType: 'image/jpeg',
  });

  assert.strictEqual(response.status, 415);
  const payload = await response.json();
  assert.strictEqual(payload.error, 'mime_type_mismatch');
});

test('fluxo de upload, listagem por usuário e download funciona', async () => {
  const owner = `user-${Date.now()}-owner`;
  const other = `user-${Date.now()}-other`;

  const uploadOwnerResponse = await uploadDocument({
    userId: owner,
    filename: 'owner-file.pdf',
    content: '%PDF-1.4 owner file',
  });

  assert.strictEqual(uploadOwnerResponse.status, 201);
  const ownerMetadata = await uploadOwnerResponse.json();
  assert.ok(ownerMetadata.id);
  assert.strictEqual(ownerMetadata.owner, owner);

  const uploadOtherResponse = await uploadDocument({
    userId: other,
    filename: 'other-file.pdf',
    content: '%PDF-1.4 other file',
  });

  assert.strictEqual(uploadOtherResponse.status, 201);
  const otherMetadata = await uploadOtherResponse.json();
  assert.ok(otherMetadata.id);

  const listOwnerResponse = await fetch(`${baseUrl}/documents`, {
    headers: {
      'X-User-Id': owner,
    },
  });

  assert.strictEqual(listOwnerResponse.status, 200);
  const listOwnerPayload = await listOwnerResponse.json();
  assert.strictEqual(listOwnerPayload.count, 1);
  assert.strictEqual(listOwnerPayload.items[0].id, ownerMetadata.id);

  const listOtherResponse = await fetch(`${baseUrl}/documents`, {
    headers: {
      'X-User-Id': other,
    },
  });

  assert.strictEqual(listOtherResponse.status, 200);
  const listOtherPayload = await listOtherResponse.json();
  assert.strictEqual(listOtherPayload.count, 1);
  assert.strictEqual(listOtherPayload.items[0].id, otherMetadata.id);

  const downloadResponse = await fetch(`${baseUrl}/documents/${ownerMetadata.id}/download`, {
    headers: {
      'X-User-Id': owner,
    },
  });

  assert.strictEqual(downloadResponse.status, 200);
  const contentDisposition = downloadResponse.headers.get('content-disposition') || '';
  assert.ok(contentDisposition.includes('owner-file.pdf'));
  const downloadBuffer = Buffer.from(await downloadResponse.arrayBuffer());
  assert.ok(downloadBuffer.length > 0);

  const forbiddenResponse = await fetch(`${baseUrl}/documents/${ownerMetadata.id}/download`, {
    headers: {
      'X-User-Id': other,
    },
  });

  assert.strictEqual(forbiddenResponse.status, 403);
  const forbiddenPayload = await forbiddenResponse.json();
  assert.strictEqual(forbiddenPayload.error, 'document_forbidden');
});

test('download de documento inexistente retorna 404', async () => {
  const response = await fetch(`${baseUrl}/documents/non-existent-id/download`, {
    headers: {
      'X-User-Id': `user-${Date.now()}`,
    },
  });

  assert.strictEqual(response.status, 404);
  const payload = await response.json();
  assert.strictEqual(payload.error, 'document_not_found');
});
