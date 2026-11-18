---
issue: 2
status: rascunho   # rascunho | aprovada
---

# US02 — Cadastro e Gestão de Pacientes com Comorbidades

## O problema

O fisioterapeuta hoje não tem onde registrar seus pacientes de forma centralizada e segura: sem cadastro de paciente, não há como vincular comorbidades, queixa principal e histórico clínico a cada pessoa, nem como garantir que uma carteira seja visível apenas para quem a cadastrou. Sem esse cadastro, as histórias seguintes (agendamento, conduta terapêutica e cobrança) não têm a quem se vincular — e dados clínicos sensíveis poderiam se misturar entre profissionais.

Esta história também fecha o **ID9** do checklist: guarda de autenticação global, papéis (`Roles`) com guard próprio, relação 1:N usuário → pacientes com isolamento no serviço e documentação `Bearer` no Swagger.

## A história

**Como** fisioterapeuta autenticado, **eu quero** cadastrar, listar, visualizar e atualizar pacientes com seus dados pessoais, queixa principal, histórico clínico e comorbidades, **para que** eu mantenha um registro clínico centralizado e organizado de cada pessoa sob meus cuidados.

## Critérios de aceite

- [ ] **CA1 — Dado** que estou autenticado e informo nome completo, CPF válido (formato e dígitos verificadores), telefone (contato), data de nascimento (obrigatória, não pode ser futura) e lista de comorbidades (strings livres, pode ser vazia), **quando** salvo o cadastro, **então** o paciente é registrado com sucesso e vinculado exclusivamente à minha conta (RN01).
- [ ] **CA2 — Dado** que informo um CPF cujos dígitos verificadores não conferem ou cujo formato é inválido, **quando** submeto o cadastro, **então** o sistema rejeita com erro específico do campo CPF e nada é salvo.
- [ ] **CA3 — Dado** que já possuo um paciente com determinado CPF na minha carteira (RN12), **quando** tento cadastrar outro paciente com o mesmo CPF para a mesma conta, **então** o sistema impede a duplicidade e retorna erro informando que o CPF já está em uso; o mesmo CPF cadastrado por outro fisioterapeuta é permitido.
- [ ] **CA4 — Dado** que submeto o formulário de cadastro com campos obrigatórios em branco (nome completo, CPF, telefone ou data de nascimento), **quando** o formulário é enviado, **então** o sistema rejeita o cadastro, aponta os campos faltantes e nada é salvo.
- [ ] **CA5 — Dado** que estou autenticado e cadastro ou edito um paciente, **quando** preencho os campos opcionais "Queixa principal" e "Histórico Clínico" e salvo, **então** os dois textos são guardados no cadastro e aparecem no perfil do paciente, junto com as comorbidades.
- [ ] **CA6 — Dado** que possuo pacientes cadastrados e ativos, **quando** consulto a listagem de pacientes, **então** o sistema exibe apenas os pacientes que pertencem a mim, com opção de busca por nome (parcial, sem diferenciar maiúsculas de minúsculas); pacientes inativados não aparecem, e o CPF não é exibido na listagem.
- [ ] **CA7 — Dado** que ainda não cadastrei nenhum paciente, **quando** consulto a listagem, **então** o sistema exibe um estado vazio (*empty state*) informando que nenhum paciente foi encontrado e sugerindo o primeiro cadastro.
- [ ] **CA8 — Dado** que tento consultar, editar ou inativar um paciente que pertence a outro fisioterapeuta, **quando** realizo a ação, **então** o sistema recusa a operação com **HTTP 404**, não retorna nenhum dado do paciente e não confirma nem nega a existência do registro (RN01). Motivo da escolha de 404 sobre 403: a resposta não revela se o paciente existe, impedindo que um fisioterapeuta enumere cadastros de terceiros por tentativa e erro.
- [ ] **CA9 — Dado** que estou autenticado e inativo um paciente meu, **quando** a inativação é confirmada, **então** o paciente some da listagem ativa e seus dados são preservados, sem exclusão física (RN09); **reativar** devolve o paciente à listagem ativa. Não existe exclusão definitiva de paciente nesta história.
- [ ] **CA10 — Dado** que estou autenticado e edito um paciente meu, **quando** altero dados (nome, CPF, telefone, data de nascimento, queixa principal, histórico clínico ou comorbidades) e salvo, **então** as alterações são persistidas, o perfil reflete os novos dados e as validações de CA2 e CA3 valem também na edição.
- [ ] **CA11 — Dado** que preencho o formulário de cadastro ou edição e submeto, **quando** a requisição falha por erro de rede ou timeout, **então** uma mensagem de erro de conectividade é exibida e os campos permanecem preenchidos para nova tentativa.
- [ ] **CA12 — Dado** que a API está no ar, **quando** uma rota não marcada com `@Public()` é chamada sem token válido, **então** o Guard global de autenticação (`APP_GUARD`, `JwtAuthGuard`) recusa a chamada com 401 antes de qualquer controller rodar; apenas cadastro e login são `@Public()`.
- [ ] **CA13 — Dado** que um fisioterapeuta se cadastra, **quando** a conta é criada, **então** o papel (enum `Role` — CUSTOMER/ADMIN ou equivalente) é **fixado pelo servidor** no cadastro (papel padrão de fisioterapeuta), ignorando qualquer papel enviado pelo cliente, é persistido no `User` e passa a constar no payload do token.
- [ ] **CA14 — Dado** que um endpoint declara o papel exigido com `@Roles()`, **quando** é chamado com token válido de usuário sem esse papel, **então** o `RolesGuard` devolve 403; com o papel exigido, a chamada segue normalmente. Para demonstrar o 403 existe uma rota mínima protegida com `@Roles(Role.ADMIN)` (ex.: `GET /admin/ping`), cuja única função é provar o bloqueio de papel — ela não implementa nenhuma funcionalidade administrativa.
- [ ] **CA15 — Dado** que o schema Prisma é migrado, **então** existe a relação 1:N `User → Patient` com `userId` obrigatório em `Patient`, e toda consulta/alteração de pacientes no Service filtra por `userId` do token (regra de dono aplicada na camada de serviço, não só no controller).
- [ ] **CA16 — Dado** que abro a documentação Swagger (`/docs`), **quando** uso o botão *Authorize*, **então** consigo informar o token Bearer e chamar as rotas protegidas pela própria UI; os endpoints protegidos declaram o esquema Bearer (`addBearerAuth` / `@ApiBearerAuth`).
- [ ] **CA17 — Dado** os testes negativos de acesso, **quando** rodam, **então** cobrem: sem token = 401; token de papel errado = 403; paciente de outro fisioterapeuta = 404 (CA8); todos passando na suíte.
- [ ] **CA18 — Dado** os casos tristes de autenticação, **quando** rodam, **então** cobrem: mesma mensagem genérica para e-mail inexistente e senha errada (já implementado em US01); token expirado = 401; token ausente = 401; token adulterado (assinatura inválida) = 401.
- [ ] **CA19 — Dado** que o frontend consome a API, **quando** qualquer requisição autenticada responde 401, **então** o tratamento acontece em um único lugar — o interceptor HTTP (`jwtInterceptor`): limpa o token da sessão e redireciona para `/login` (exceto na própria chamada de login), sem tratamento ad-hoc nas telas; o token é sempre lido do envelope (`response.data`) nos services, como já ocorre em `auth.service.ts`.
- [ ] **CA20 — Dado** que submeto login com um e-mail que não existe no sistema, **quando** o serviço processa a requisição, **então** a verificação de senha (bcrypt) é executada mesmo assim, contra um hash dummy pré-computado, de modo que o tempo de resposta não revela a existência da conta; a mensagem permanece "Credenciais inválidas". Hoje o `login()` faz curto-circuito em `!user` e não chama o `bcrypt.compare` nesse caso — esta história corrige isso.

## Fora de escopo

- Exclusão definitiva de paciente — nesta história só existe inativar/reativar (RN09).
- RBAC administrativo completo — o enum `Role`, o `RolesGuard` e uma rota mínima `@Roles(Role.ADMIN)` (demonstrativa do 403, CA14) entram nesta história, mas não há telas nem ações administrativas; o papel `ADMIN` não ganha nenhum uso funcional além da rota mínima.
- Catálogo mestre de comorbidades — a lista é de strings livres por paciente; não há cadastro de doenças nem padronização (diabetes × hipertensão como itens de um mesmo campo texto, por exemplo).
- Agendamento de sessões e registro de conduta/atendimento (US03) — RN03 (vínculo clínico obrigatório) não tem objeto nesta história; paciente não tem histórico clínico de sessões ainda.
- Cobranças e pagamentos (US04).
- E-mail do paciente — o campo "contato" é telefone; paciente não tem login nem e-mail no sistema.
- Paginação da listagem — a lista é completa (carteira do fisioterapeuta), com busca por nome.
- Documentos ou anexos no prontuário (exames, laudos).
- Notificações (SMS/WhatsApp/e-mail) para o paciente.
- Importação em massa de pacientes.

## Abandono no meio

Não há nó vermelho no `docs/user-flows.md` para esta história — a jornada de pacientes não foi mapeada lá. Os riscos de abandono relevantes:

**Fechar a aba no meio do cadastro ou da edição:** os dados do formulário são perdidos, pois não há rascunho persistido nesta história. O paciente não é criado/alterado no servidor — o estado salvo é sempre o último confirmado. O usuário refaz o formulário; não há risco de registro parcial porque a API só persiste o cadastro completo na submissão.

**Requisição falhando por rede/timeout no salvamento (CA11):** mensagem de erro de conectividade e formulário permanece preenchido para nova tentativa. Como a unicidade de CPF é garantida na carteira (CA3/RN12), reenviar não cria duplicidade.

**Sessão expirando com o formulário aberto:** a resposta 401 derruba o usuário para a tela de login (interceptor único do frontend, CA19); com o Guard global (CA12), token expirado, ausente ou adulterado falha antes de qualquer controller; os dados do formulário aberto são perdidos.

## Assume que

| Premissa | Issue que fecha |
| --- | --- |
| RN09 só tem efeito pleno quando houver atendimentos e cobranças vinculados ao paciente; nesta história o paciente ainda não tem histórico clínico ou financeiro, então inativar/reativar opera sobre um cadastro sem vínculos. | #3 (US03) e #4 (US04) |

## Depende de

- #1 (US01 — Cadastro e Autenticação do Fisioterapeuta) — já na `main` (PR #11 e commits de envelope). Fornece autenticação, sessão de 1 hora e o interceptor/guarda de rotas protegidas usados por todas as ações desta história.

## Dúvidas em aberto

| # | Dúvida | Quem responde |
| --- | --- | --- |
