# Parecer de Código — Tarefa 9 (R2)

**Veredito:** APONTAMENTOS

## Escopo revisado

- Base: `a59e66614d6b042d695ef8469d7a22807f0d316c` (branch `2-cadastro-gestao-pacientes`, alterações staged conforme `git status`).
- Diff revisado: inclui frontend T9 (`apps/web/src/app/features/patients/**`, rotas, proxy) e expansão mínima backend de listagem por `status` (`dto`, controller, service, specs).
- R1 considerada: `reviews/tarefa-09-codigo-r1.md`, `tarefa-09-conformidade-r1.md`, `tarefa-09-decisoes-r1.md`. S2/S3 recusados e não reabertos.
- Validações executadas (somente leitura):
  - `cd apps/api; npx vitest run src/modules/patients` → **2 arquivos, 52 testes, passando**.
  - `cd apps/web; npm run test -- --no-watch --include="src/app/features/patients/**/*.spec.ts"` → **4 arquivos, 24 testes, passando**.
  - `cd apps/web; npm run test -- --no-watch --include="src/app/core/interceptors/jwt.interceptor.spec.ts"` → **1 arquivo, 6 testes, passando**.
  - Não executei a suíte web completa.

## Apontamentos (bloqueiam)

1. **R1#1/CA10 não comprovado: fluxo de edição sem cobertura de teste exigida pela decisão R1** — `apps/web/src/app/features/patients/patient-form/patient-form.component.spec.ts:34-158`
   **Regra violada:** Decisão R1 aceita #1 ("Testes de edição: carregar paciente, update, CPF inválido, 409 e erro de rede mantendo os campos."). Ausência de prova automatizada para critério/decisão aceita deixa regressão concreta passar.
   **Prejuízo concreto:** O componente implementa edição (`patient-form.component.ts:58-90,160-165`), mas a spec só exercita criação. Não há teste que monte rota com `id`, verifique `getById` preenchendo o formulário, submeta `update`, ou cubra CA2 inválido/CA3 409/CA11 rede mantendo campos no modo edição. Uma regressão que quebre carregamento, mapeamento de campos, envio por `PUT` ou tratamento de erro na edição passaria sem sinalização.

2. **R1#3/CA11 incompleto no perfil: faltam testes de erro de rede em carregar, inativar e reativar** — `apps/web/src/app/features/patients/patient-profile/patient-profile.component.spec.ts:48-61`
   **Regra violada:** Decisão R1 aceita #3 ("Testes de erro de rede em inativar, reativar e carregar perfil.").
   **Prejuízo concreto:** O perfil tem tratamento para `status === 0` em `loadPatient`, `onInactivate` e `onReactivate` (`patient-profile.component.ts:48-76`), mas a spec só cobre exibição (CA5) e inativar feliz. Falta prova para falha de rede ao carregar perfil, ao inativar e ao reativar. Regressões podem ocultar a mensagem de conectividade ou deixar a tela sem feedback, violando CA11 sem quebrar testes.

3. **R1#5 não totalmente corrigido: mojibake persiste em mensagens/labels e testes mascaram parte do texto** — `apps/web/src/app/features/patients/patient-form/patient-form.component.ts:95,104,105,116,125`; `apps/web/src/app/features/patients/patient-form/patient-form.component.spec.ts:78,100,111,130,143`; `apps/web/src/app/features/patients/patient-profile/patient-profile.component.spec.ts:49,56`; `apps/web/src/app/features/patients/patients-list/patients-list.component.spec.ts:56,74`
   **Regra violada:** Decisão R1 aceita #5 ("Regravar em UTF-8 sem BOM, corrigir as strings e fazer os testes assertarem o texto acentuado correto."). Qualidade sustentável/manutenibilidade: texto de UI corrompido é defeito concreto para o usuário.
   **Prejuízo concreto:** O usuário verá mensagens como `Nome � obrigatório.`, `CPF � obrigatório.`, `Informe 11 d�gitos.`, `Telefone � obrigatório.`, `Data de nascimento � obrigatória.` no formulário. Os testes ainda carregam nomes/descrições corrompidas e, onde checam erro, evitam o texto acentuado completo (ex.: só `toContain('CPF')`). Isso mascara o defeito e permite que mensagens quebradas voltem/persistam.

4. **R1#4 não corrigido: teste de lista ainda nomeado com falsa confiança sobre CA6/escopo por dono** — `apps/web/src/app/features/patients/patients-list/patients-list.component.spec.ts:56-61`
   **Regra violada:** Decisão R1 aceita #4 ("Renomear o teste da lista para o que ele prova.").
   **Prejuízo concreto:** O teste se chama `deve exibir pacientes retornados pelo servi�o (CA6)`, mas apenas verifica renderização dos itens retornados pelo mock e ausência de CPF. Ele não prova escopo por dono. O nome mantém falsa confiança sobre cobertura de CA6, dificultando leitura do que realmente está protegido por teste.

## Sugestões (não bloqueiam)

- **Assertar texto acentuado completo nas mensagens de validação do form.** Após corrigir o mojibake, vale substituir asserções fracas como `toContain('CPF')` por mensagens completas esperadas (`CPF é obrigatório.`, `CPF inválido. Informe 11 dígitos.` etc.), reduzindo chance de regressão textual.
- **Mensagem 404 no perfil sem rota de recuperação.** `PatientProfileComponent` mostra `Paciente não encontrado.`; como melhoria, considerar ação/link de retorno à lista quando `patient()` for nulo e houver `actionError`.

## Observações fora do escopo deste diff

- Não reabri S2 (fallback `erro`/`message`) nem S3 (acessibilidade `aria-*`), conforme decisão R1.
- A expansão backend para `GET /patients?status=inactive` está contida e correta no escopo revisado: DTO valida `status` (`IsIn`), controller repassa query, service filtra por `userId` + `isActive` e default permanece `active`; testes cobrem dono/isolamento. Sem `userId` vindo do front, sem CPF no DTO de listagem, sem endpoint de exclusão física.

## Conclusão

A R2 avançou nos pontos estruturais importantes (CA9 alcançável com filtro/reativar, tratamento visível de erros no perfil/lista, escopo backend por `userId`, sem 401 ad-hoc e sem exclusão física), mas **não posso aprovar** enquanto as correções aceitas de R1 para edição/CA10, CA11 do perfil, mojibake/textos acentuados e renomeação do teste CA6 não estiverem completamente atendidas.
