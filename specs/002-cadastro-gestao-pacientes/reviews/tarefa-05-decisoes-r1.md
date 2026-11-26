# Decisões — Tarefa 5, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Mensagens de validação/erro com encoding corrompido (mojibake), comprometendo clareza exigida por CA2/CA3/CA4 | conformidade/código | aceito | Mensagens corrompidas por encoding. Regravar os arquivos afetados em UTF-8 sem BOM, conferir os bytes e fazer os testes assertarem a mensagem exata acentuada (ex.: “CPF inválido.”, “CPF já está em uso.”). |
| 2 | Service retorna entidade Prisma bruta ao controller, violando ID6 do `docs/architecture.md` | código | aceito | Criar `PatientResponseDto` e mapear no Service/Controller para não devolver a entidade Prisma bruta (ID6), de modo que campos sensíveis sejam controlados num lugar só. |
| 3a | Teste com `userId` no body esperando 400 | código (sugestão promovida) | aceito | Promovida pelo usuário na triagem; prova `forbidNonWhitelisted` e proteção contra `userId` vindo do cliente. |
| 3b | Teste de CPF com dígitos repetidos | código (sugestão promovida) | aceito | Promovida pelo usuário na triagem; reforça validação módulo 11/CPF inválido. |
| 3c | Remover `normalizeCpf` e `CPF_LENGTH` se não forem usados | código (sugestão promovida) | aceito | Promovida pelo usuário na triagem; remover código morto pequeno. |
