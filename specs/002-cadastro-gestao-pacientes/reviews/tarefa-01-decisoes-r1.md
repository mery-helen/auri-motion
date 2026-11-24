# Decisões — Tarefa 1, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Nomenclatura `Patient` diverge do glossário: `complaint`/`active` em vez de `chiefComplaint`/`isActive` | conformidade/código | aceito | O glossário do `docs/architecture.md` é a régua do projeto; renomear agora evita retrabalho em DTOs, services e frontend. |
| 2 | `birthDate` como `TIMESTAMP(3)` em vez de `date` civil (`@db.Date`) | conformidade | aceito | `birthDate` é data civil; usar `@db.Date` evita ambiguidade de fuso e alinha com o ER e com a validação “não futura” do CA1. |
| 3a | Fortalecer asserção de `User.role` no teste (`udt_name = 'Role'`, default `CUSTOMER`) | código (sugestão promovida) | aceito | Promovida pelo usuário na triagem para tornar o teste fiel ao contrato da tarefa. |
| 3b | Remover BOM de `apps/api/test/patient-model.e2e-spec.ts` | código (sugestão promovida) | aceito | Promovida pelo usuário na triagem; alinhamento ao padrão do repo. |
