# Decisões — Tarefa 9, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | CA10 sem cobertura de teste para fluxo de edição (carregar, update, CA2/CA3/CA11 na edição) | conformidade | aceito | "Testes de edição: carregar paciente, update, CPF inválido, 409 e erro de rede mantendo os campos." |
| 2 | CA9 "reativar devolve à listagem ativa" sem fluxo web alcançável/comprovado | conformidade | aceito | "Adicionar filtro \`mostrar inativos\` na lista, com botão Reativar. Isso exige parâmetro no GET /patients (ex.: ?status=inactive), com DTO de query, teste e escopo por userId. Se preferir, registre como tarefa 9b separada, mas antes da T10." Decisão do orquestrador: implementar na R2 da Tarefa 9 (mesmo ciclo), por ser correção direta do CA9 apontado; expansão de escopo limitada ao contrato de listagem necessário para reativação alcançável, com testes e regra de dono. |
| 3 | CA11 não coberto por teste para falhas de rede em inativar/reativar/carregar perfil | conformidade | aceito | "Testes de erro de rede em inativar, reativar e carregar perfil." |
| 4 | CA6 teste nomeado com falsa confiança sobre escopo por dono | conformidade (baixa) | aceito | "Renomear o teste da lista para o que ele prova." |
| 5 | Texto de UI corrompido (mojibake) em mensagens/labels; testes mascaram | código | aceito | "Regravar em UTF-8 sem BOM, corrigir as strings e fazer os testes assertarem o texto acentuado correto." |
| 6 | Falhas não relacionadas à conectividade engolidas silenciosamente no perfil/lista | código | aceito | "Mensagem visível para falhas que não sejam conectividade; 404 com mensagem própria; 401 permanece só no interceptor." |
| S1 | Cobertura de testes estreita para CAs declarados | código (sugestão) | recusado | Coberta pelos itens aceitos 1, 2 e 3; sem promoção separada. |
| S2 | Consistência tratamento erro API (`erro`/`message` fallback) | código (sugestão) | recusado | "S2 é inofensivo; recuso nesta rodada." |
| S3 | Acessibilidade básica (`aria-describedby`/`aria-invalid`/`aria-live`) | código (sugestão) | recusado | "S3 fica para o fim se houver tempo; recuso nesta rodada." |
