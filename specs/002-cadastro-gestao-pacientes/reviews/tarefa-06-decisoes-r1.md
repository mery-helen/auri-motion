# Decisões — Tarefa 6, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Teste não prova isolamento entre dois fisioterapeutas na listagem (`GET /patients`), apenas afirma shape do `where` para um único usuário | conformidade | aceito | Transformar o teste “does not return patients from another physiotherapist” em cenário real com dois fisioterapeutas (tokens distintos), com o mock de `findMany` devolvendo dados conforme o `userId` do `where`, e provar que cada um recebe só os seus. |
| 2a | Cobertura "inativos não aparecem" fraca: baseada no filtro `where`, sem cenário observável com paciente inativo no mock | conformidade (observação promovida) | aceito | Promovida pelo usuário: caso de teste com paciente inativo no mock, provando que ele não aparece na resposta. |
| 2b | `@Query('search') search?: string` cru, sem DTO de validação (ID7) | código (sugestão promovida) | aceito | Promovida pelo usuário: criar `ListPatientsQueryDto` com `@IsOptional() @IsString()` para o `search`. |
| 2c | `PatientListItemDto` expõe `userId` (CA6 só proíbe CPF; minimização de dados) | conformidade (observação promovida) / usuário promoveu | aceito | Promovida pelo usuário: remover `userId` do `PatientListItemDto`. |
| 3 | Swagger da resposta sem `type: [PatientListItemDto]` / DTO sem `@ApiProperty` | código (sugestão) | recusado | Recusado por ora pelo usuário: T10 cuida. |
| 4 | Lacuna de e2e com banco real (Postgres/Prisma) vs controller spec com mocks | código (sugestão) | recusado | Recusado por ora pelo usuário: fora do padrão do repo. |
