# Your Real Game

Cria uma web app responsiva chamada "Your Real Game": um RPG da vida real em que o utilizador transforma as suas tarefas diárias num jogo. Cada tarefa concluída dá XP, o XP faz subir de nível, e falhar um dia parte a streak. O público são pessoas esquecidas e pouco organizadas que querem treinar disciplina, foco e resiliência. O conceito é "you vs you" (slogan: "Joga o teu jogo real").

IDIOMAS (i18n):
- Implementa internacionalização desde o início (por exemplo com react-i18next), com dois idiomas: português de Portugal (pt-PT, idioma por defeito) e inglês (en)
- NENHUM texto da interface pode ficar escrito diretamente nos componentes: todos os textos vêm de ficheiros de tradução (pt-PT.json e en.json)
- Seletor de idioma nas Definições e no onboarding; a escolha fica guardada no perfil do utilizador (campo idioma) e no localStorage para utilizadores sem sessão
- Datas, números e nomes de dias da semana também seguem o idioma escolhido
- Ao adicionar novos ecrãs no futuro, as traduções têm de ser sempre adicionadas aos dois ficheiros

DESIGN E LAYOUT RESPONSIVO:
- Funciona bem em telemóvel E em desktop. Desenha mobile-first e adapta a desktop
- Telemóvel: navegação inferior com os separadores Hoje, Perfil e Definições, botões grandes e fáceis de tocar
- Desktop (ecrãs largos): barra lateral fixa à esquerda com a navegação, conteúdo centrado com largura máxima confortável, e no ecrã Hoje um layout em duas colunas (lista de missões à esquerda; cartão com nível, barra de XP e streak à direita)
- Tablet: layout intermédio
- Estilo RPG moderno e limpo, tema escuro com acentos neon (roxo e ciano), cantos arredondados, tipografia forte nos números
- Animações suaves: ao marcar uma tarefa, mostrar "+XP" a subir e a barra de XP a encher; ao subir de nível, ecrã de celebração com confettis
- Tudo tem de funcionar com toque e com rato/teclado (foco visível, atalhos simples no desktop, como tecla "N" para nova tarefa)

BACKEND: usa Supabase (autenticação por email e password + base de dados) com RLS, para que cada utilizador só aceda aos seus próprios dados.

TABELAS:
- profiles: id (= auth user), nome, avatar, idioma (default 'pt-PT'), xp_total, nivel, streak_atual, streak_recorde, ultimo_dia_completo, minimo_streak (default 70), fuso_horario (default 'Europe/Lisbon'), criado_em
- categories: id, user_id, nome, emoji, cor (categorias personalizadas por utilizador)
- tasks: id, user_id, titulo, descricao (opcional), category_id, dificuldade (facil, media, dificil, epica), xp (calculado pela dificuldade), dias_da_semana (array de 0-6), hora_lembrete (opcional), ativa (boolean), criado_em
- task_completions: id, task_id, user_id, data (date), xp_ganho, criado_em, com restrição única (task_id, data) para não completar duas vezes no mesmo dia

PERSONALIZAÇÃO TOTAL DAS TAREFAS (muito importante):
Cada utilizador cria as suas próprias tarefas do zero, sem tarefas pré-definidas obrigatórias. Ao criar ou editar uma tarefa pode escolher:
- título e descrição livres
- categoria: Saúde, Mente, Trabalho, Casa, Finanças e Social (categorias iniciais que o utilizador pode editar ou apagar) ou criar categorias próprias com nome, emoji e cor
- dificuldade: Fácil (10 XP), Média (20 XP), Difícil (35 XP), Épica (50 XP)
- dias da semana em que se repete (todos os dias, dias úteis, fim de semana, ou dias específicos)
- hora do lembrete (opcional)
Pode editar, pausar e apagar tarefas a qualquer momento.

ONBOARDING (primeira vez que entra):
1. Ecrã de boas-vindas com o conceito "Joga o teu jogo real" e escolha de idioma (pt-PT ou English)
2. Escolher nome e avatar (emoji ou ícone)
3. "Quais são as áreas da tua vida que queres melhorar?" (multi-seleção das categorias)
4. Criar as 3 primeiras tarefas com o formulário personalizado, com sugestões opcionais que o utilizador pode aceitar, editar ou ignorar
5. Ir para o ecrã Hoje

ECRÃ "HOJE" (principal):
- Cabeçalho com avatar, nome, nível, barra de XP (XP atual / XP para o próximo nível) e streak com 🔥
- Lista das missões de hoje (só as tarefas que se aplicam ao dia da semana atual), com cor por categoria
- Botão de check grande em cada tarefa; ao marcar, ganha XP com animação; permitir desmarcar (e retirar o XP) no mesmo dia
- Barra de progresso do dia (ex.: 3/5 feitas)
- Bónus de "dia perfeito": +50 XP ao completar todas as tarefas do dia
- Botão "+" para adicionar tarefa rapidamente (flutuante no telemóvel, botão visível no topo no desktop)
- Estado vazio simpático se ainda não houver tarefas

SISTEMA DE NÍVEIS:
- XP necessário para subir do nível N para N+1 = round(100 × N^1.4)
- Ao subir, mostrar ecrã de celebração com o novo nível
- Títulos por faixa: Nível 1–5 "Aprendiz", 6–15 "Guerreiro", 16–30 "Mestre", 31+ "Lenda" (traduzidos em ambos os idiomas)

STREAK:
- O dia conta como "cumprido" se o utilizador completar pelo menos 70% das tarefas desse dia (ajustável nas Definições, entre 50% e 100%)
- Dia cumprido: streak +1 (e atualizar o recorde se for superado)
- Se um dia terminar sem cumprir o mínimo, a streak volta a 0
- Multiplicador de XP por streak: 7+ dias = x1.2, 30+ dias = x1.5, 100+ dias = x2
- Os dias são calculados pelo fuso horário do utilizador (Europe/Lisbon por defeito), não em UTC
- Mensagem sem culpa quando a streak se parte (ex.: "Caíste. Os melhores levantam-se mais depressa.") e mostrar o recorde

LÓGICA SEGURA: faz o cálculo de XP, nível e streak numa função do Supabase (RPC ou edge function) e não apenas no frontend, para os dados não poderem ser manipulados pelo cliente.

ECRÃ PERFIL: avatar, nome, nível, título, XP total, streak atual e recorde, total de tarefas concluídas.

ECRÃ DEFINIÇÕES: editar nome e avatar, idioma, gerir tarefas e categorias (editar, pausar, apagar), ajustar o mínimo da streak, terminar sessão.

NÃO FAZER AGORA (virão em fases seguintes): tarefas semanais e mensais, goals, loja, moedas, badges, amigos, notificações push, IA.

Começa por configurar a autenticação, as tabelas e o sistema de i18n, depois constrói o onboarding, o ecrã Hoje e a lógica de XP/nível/streak. Mantém o código organizado em componentes reutilizáveis, porque vamos expandir por fases.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://play-yrg.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/74eec7e8-4de9-40d1-996d-4e7253636eb2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
