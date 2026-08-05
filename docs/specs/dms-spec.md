# Especificacao - Document Management System (DMS)

## 1. Objetivo

Entregar um sistema web simples para gestao de documentos por usuario, com upload, listagem e download de arquivos, usando armazenamento local no backend.

## 2. Escopo

### Dentro do escopo

- Upload de documentos via `multipart/form-data`.
- Listagem de documentos por usuario (segregacao por owner).
- Download de documentos por identificador.
- Armazenamento local de arquivos com `multer` e `diskStorage`.
- Metadados mantidos em memoria nesta fase.
- Arquitetura backend em camadas: `routes -> controllers -> services -> repositories`.

### Fora do escopo

- Armazenamento externo (cloud, S3, blob storage etc.).
- Banco de dados persistente para metadados.
- Versionamento de documentos.
- Compartilhamento de documentos entre usuarios.
- Autenticacao forte (JWT/OAuth) nesta fase inicial.

## 3. Requisitos funcionais

| ID    | Requisito |
| ----- | --------- |
| RF-01 | O sistema deve permitir upload de documento com campo `file`. |
| RF-02 | O sistema deve exigir cabecalho `X-User-Id` nas rotas de negocio. |
| RF-03 | O sistema deve registrar metadados do documento apos upload valido. |
| RF-04 | O sistema deve listar apenas documentos do usuario solicitante. |
| RF-05 | O sistema deve permitir download apenas para o dono do documento. |
| RF-06 | O sistema deve retornar erro 404 para documento inexistente. |
| RF-07 | O sistema deve manter endpoint de healthcheck (`GET /health`). |

## 4. Requisitos nao funcionais

| ID     | Requisito |
| ------ | --------- |
| RNF-01 | Backend em Node.js + Express (CommonJS). |
| RNF-02 | Upload com `multer` e `diskStorage` no filesystem local. |
| RNF-03 | Configuracao via variaveis de ambiente (12-Factor). |
| RNF-04 | Metadados em memoria para simplicidade da fase inicial. |
| RNF-05 | Tratamento padronizado de erros em JSON. |
| RNF-06 | Testes backend com `node:test`. |

## 5. Modelo de dados (metadados do documento)

### Entidade `DocumentMetadata`

| Campo        | Tipo   | Obrigatorio | Descricao |
| ------------ | ------ | ----------- | --------- |
| id           | string | Sim         | Identificador unico do documento |
| originalName | string | Sim         | Nome original do arquivo enviado |
| storedName   | string | Sim         | Nome unico do arquivo salvo em disco |
| mimeType     | string | Sim         | MIME type do arquivo |
| size         | number | Sim         | Tamanho em bytes |
| uploadedAt   | string | Sim         | Data/hora do upload (ISO 8601) |
| owner        | string | Sim         | Identificador do usuario dono |
| path         | string | Sim         | Caminho absoluto do arquivo salvo |

### Persistencia de metadados

- Estrutura em memoria baseada em `Map` indexado por `id`.
- Listagem por usuario feita por filtro em memoria.

## 6. Contratos de API

### Convencoes gerais

- Header obrigatorio nas rotas de negocio: `X-User-Id`.
- Prefixo frontend em desenvolvimento: `/api` (proxy para backend).
- Formato de erro JSON:
  - `error`: codigo estavel
  - `message`: mensagem descritiva
  - `details`: opcional

### `POST /upload`

Faz upload de um documento e retorna seus metadados.

#### Request

- `Content-Type`: `multipart/form-data`
- Header: `X-User-Id` (obrigatorio)
- Campo de arquivo: `file` (obrigatorio)

#### Response

- `201 Created`

```json
{
  "id": "uuid",
  "originalName": "contrato.pdf",
  "mimeType": "application/pdf",
  "size": 12345,
  "uploadedAt": "2026-08-05T12:34:56.000Z",
  "owner": "user-123"
}
```

#### Erros

- `400 Bad Request`
  - `missing_user_id`
  - `missing_file`
  - `multer_error`
- `413 Payload Too Large`
  - `file_too_large`
- `415 Unsupported Media Type`
  - `unsupported_media_type`
- `500 Internal Server Error`
  - `internal_error`

### `GET /documents`

Lista documentos do usuario solicitante.

#### Request

- Header: `X-User-Id` (obrigatorio)

#### Response

- `200 OK`

```json
{
  "items": [
    {
      "id": "uuid",
      "originalName": "contrato.pdf",
      "mimeType": "application/pdf",
      "size": 12345,
      "uploadedAt": "2026-08-05T12:34:56.000Z",
      "owner": "user-123"
    }
  ],
  "count": 1
}
```

#### Erros

- `400 Bad Request`
  - `missing_user_id`
- `500 Internal Server Error`
  - `internal_error`

### `GET /documents/:id/download`

Baixa o arquivo binario de um documento valido do usuario.

#### Request

- Header: `X-User-Id` (obrigatorio)
- Path param: `id`

#### Response

- `200 OK`
- Corpo binario do arquivo
- `Content-Disposition` com nome original do arquivo

#### Erros

- `400 Bad Request`
  - `missing_user_id`
  - `missing_document_id`
- `403 Forbidden`
  - `document_forbidden`
- `404 Not Found`
  - `document_not_found`
  - `file_not_found`
- `500 Internal Server Error`
  - `internal_error`

### `GET /health`

#### Response

- `200 OK`

```json
{
  "status": "ok"
}
```

## 7. Decisoes arquiteturais

- Camada de `routes` concentra definicao de endpoints, middlewares e adaptadores do `multer`.
- Camada de `controllers` concentra entrada/saida HTTP e serializacao de respostas.
- Camada de `services` concentra regras de negocio e autorizacao simples por owner.
- Camada de `repositories` concentra persistencia (metadados em memoria e verificacao de arquivo em disco).
- Frontend segue arquitetura baseada em componentes React (`components`, `pages`, `services`).
- Restricao de armazenamento local respeitada com `multer.diskStorage` e diretorio local.

## 8. Plano de execucao em etapas

### Etapa 1 - Estrutura de camadas do backend

- Status: Concluida
- Entregas:
  - Composicao da aplicacao com rotas de documentos.
  - Separacao por camadas (`routes`, `controllers`, `services`, `repositories`).

### Etapa 2 - Upload local com multer

- Status: Concluida
- Entregas:
  - `POST /upload` com `multer.diskStorage`.
  - Validacao de tipo MIME e limite de tamanho.
  - Gravacao fisica no storage local e registro de metadados em memoria.

### Etapa 3 - Listagem por usuario

- Status: Concluida
- Entregas:
  - `GET /documents` filtrando por `owner` (via `X-User-Id`).

### Etapa 4 - Download com controle de ownership

- Status: Concluida
- Entregas:
  - `GET /documents/:id/download`.
  - Regras de 403 para acesso indevido e 404 para inexistencia.

### Etapa 5 - Testes backend

- Status: Concluida
- Entregas:
  - Testes de smoke + healthcheck.
  - Testes de upload, listagem, download, acesso proibido e documento inexistente.

### Etapa 6 - Integracao frontend

- Status: Pendente
- Proximo objetivo:
  - Construir componentes de upload/listagem/download no frontend usando prefixo `/api`.

### Etapa 7 - Evolucao arquitetural

- Status: Pendente
- Proximo objetivo:
  - Persistencia duravel para metadados.
  - Estrategia de autenticacao real.
  - Melhorias de observabilidade e politica de retencao.

## 9. Configuracao por ambiente

| Variavel | Padrao | Descricao |
| -------- | ------ | --------- |
| PORT | 3000 | Porta HTTP do backend |
| MAX_FILE_SIZE_BYTES | 10485760 | Limite de tamanho de upload em bytes |
| ALLOWED_MIME_TYPES | application/pdf,image/png,image/jpeg | Lista de MIME types permitidos |
| STORAGE_DIR | backend/storage (resolvido internamente) | Diretorio de armazenamento local |

## 10. Criterios de aceite atuais

- API expoe endpoints de upload/listagem/download/health.
- Storage de arquivos e local ao backend.
- Metadados sao geridos em memoria.
- Regras de autorizacao por owner e validacoes principais estao ativas.
- Testes backend essenciais estao passando.
