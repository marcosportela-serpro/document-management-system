---
description: Executa checagem rapida de qualidade (lint) por escopo no projeto.
name: lint-rapido
argument-hint: escopo (backend, frontend ou ambos)
agent: lint-checker
---

# Lint rapido por escopo

Realize uma checagem de qualidade (lint) nos fontes conforme o escopo informado em `${input:escopo:backend}`.

Escopos aceitos:

1. `backend`: execute lint apenas em `backend`.
2. `frontend`: execute lint apenas em `frontend`.
3. `ambos`: execute lint em backend e frontend.

Etapas obrigatorias:

1. Verifique se o script `lint` existe no(s) pacote(s) alvo.
2. Execute os comandos de lint no escopo solicitado.
3. Liste problemas por severidade com caminho de arquivo.
4. Informe bloqueadores de merge e comandos de correcao sugeridos.
