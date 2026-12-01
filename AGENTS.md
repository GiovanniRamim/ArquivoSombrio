# Guia para agentes

## Projeto

- Aplicação Angular 18 com componentes standalone e TypeScript em modo estrito.
- O código da aplicação fica em `src/`; siga a organização e os padrões já usados em `src/app`.
- A interface e as mensagens voltadas ao usuário devem permanecer em português.

## Implementação

- Antes de criar uma abstração ou padrão novo, procure e siga o exemplo existente mais próximo.
- Faça alterações pequenas e diretamente relacionadas à solicitação; preserve o comportamento não relacionado.
- Mantenha a tipagem segura. Evite `any` e casts que contornem a verificação de tipos.
- Prefira estilos específicos do componente; altere `src/styles.css` apenas para estilos globais.
- Ao alterar comportamento, adicione ou atualize testes focados seguindo o padrão Jasmine/Karma existente.
- Não adicione dependências sem necessidade.

## Componente Button

- Não crie novos componentes de botão. Reutilize o componente `Button` existente.
- Para um comportamento específico, prefira criar uma diretiva que implemente esse comportamento e aplicá-la onde for necessário.
- Se o comportamento for comum a todos os botões, implemente-o no componente `Button` existente.

## Componente Modal

- O componente `Modal` é um wrapper para o conteúdo que será exibido dentro dele.
- Não implemente modais novos hard-coded; reutilize o componente `Modal` existente e coloque nele o conteúdo necessário.

## Verificação

- Execute `npm run build` para validar a compilação.
- Execute `npm test -- --watch=false` para validar os testes unitários relevantes.
- Para desenvolvimento local, use `npm start`.
