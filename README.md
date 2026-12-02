# ValkAim

Painel de rotina e treino de mira para Valorant: diário (sono, água, cardio, alongamento), aquecimento RAMP, importação do KovaaK's, Aim Lab e Aimbeast, teste de reação, diário de mentalidade, treino de força e um sistema de nível/XP que premia a constância.

**Seus dados ficam no seu navegador.** O ValkAim é um site estático: não tem servidor, login nem banco de dados online. Você baixa seus dados quando quiser num arquivo JSON aberto (ou CSV para Excel/Google Sheets) e carrega de volta em qualquer computador.

## Usar

Abra o site e comece. Para não perder nada:

- **Dados e ajustes → Baixar backup** de vez em quando, ou
- **Dados e ajustes → Salvar sozinho num arquivo** (Chrome/Edge): o app grava num arquivo seu a cada mudança. Deixe esse arquivo numa pasta do Google Drive/OneDrive para ter backup na nuvem.

Limpar os dados do navegador apaga o que está nele. O backup é a sua cópia.

### KovaaK's

Em **Dados e ajustes → Importar do KovaaK's**, escolha a pasta `FPSAimTrainer\stats` (Steam → KovaaK's → Gerenciar → Ver arquivos locais). No Chrome/Edge o app lembra a pasta e basta clicar em "Sincronizar agora". Nos outros navegadores, selecione os arquivos `.csv`. Os arquivos são lidos no seu PC e não são enviados para lugar nenhum.

Cada run guarda a duração real (do início do desafio até o fim, sem as pausas), tiros, acertos, kills, sensibilidade e FOV. Runs importadas antes dessa versão são completadas sozinhas na próxima sincronização.

### Aim Lab

Em **Dados e ajustes → Importar do Aim Lab**, escolha a pasta `aimlab_tb` (cole `%USERPROFILE%\AppData\LocalLow\Statespace` na barra do seletor). O app acha o banco do jogo (`Klutch.bytes`) e lê as runs no navegador. Sincronize com o Aim Lab fechado. Em qualquer navegador também dá para selecionar o `Klutch.bytes` direto.

O banco do Aim Lab guarda o nome dos cenários da Workshop cortado ("VT Float"). Para ver o nome completo ("VT Floatshot VALORANT"), escolha também a pasta `steamapps\workshop\content\714010` da biblioteca Steam, na mesma seção. As runs já importadas são renomeadas.

### Aimbeast

Em **Dados e ajustes → Importar do Aimbeast**, escolha a pasta `Aimbeast\Trainer` (Steam → Aimbeast → Gerenciar → Ver arquivos locais). Entram as runs de Normal, Ranked e Custom com score e precisão, e o tempo jogado por dia. Nos navegadores sem pasta lembrada, dá para enviar a pasta `Trainer` pelo seletor.

### Partidas do Valorant (opcional, HenrikDev)

Em **Dados e ajustes → Partidas do Valorant**, coloque seu Riot ID e a **sua própria** chave da [HenrikDev API](https://github.com/Henrik-3/unofficial-valorant-api) (a Basic sai na hora no [painel](https://api.henrikdev.xyz/dashboard/), depois de entrar no Discord deles). O site puxa seus Deathmatches e Competitivos para Partidas, com mapa, KDA, HS%, agente e placar, sem duplicar e completando as partidas que você lançou à mão no "+1". A chave fica só no seu navegador: não entra no backup e só é enviada para a própria HenrikDev.

O ValkAim não é endossado pela Riot Games e não reflete as opiniões da Riot Games nem de ninguém envolvido na produção ou gestão de Valorant.

### Sincronização automática

No Chrome/Edge, com as pastas escolhidas, o app lê de novo o KovaaK's, o Aim Lab e o Aimbeast ao abrir o site e ao voltar para a aba. Para funcionar sem clique, escolha "Permitir em todas as visitas" quando o navegador pedir acesso à pasta.

### Análise de mira

A página **Análise de mira** separa o tempo de treino dos três programas por tipo de mira: Clicking, Tracking e Switching, e as nove subcategorias do padrão Voltaic (Dynamic, Static, Linear, Precise, Reactive, Control, Speed, Evasive, Stability). Os cenários dos benchmarks Voltaic S5.5 são reconhecidos pelo nome; os outros, por palavras no nome e, se o nome não disser nada, pelos tiros por kill do KovaaK's. O que o app não reconhecer vai para uma fila, e a sua escolha fica salva no backup.

Na mesma página fica a **Energia**: seus recordes nos cenários do benchmark Voltaic S5.5 viram um número por subcategoria (100 = Iron ... 1200 = Celestial). O **piso** (média harmônica das 9) mostra o nível puxado pela mais fraca e o **teto** (média cúbica), o puxado pela mais forte. Embaixo, o app sugere as três subcategorias para treinar agora, com o cenário e a nota que leva ao próximo rank.

A **Evolução** mostra, para cada cenário, o recorde junto da mediana das últimas 10 runs (que sobe antes do recorde), a precisão ou a eficiência de dano no tempo e um diagnóstico curto: recorde novo, piso subindo, platô ou queda. Também mostra o piso e o teto da Energia semana a semana, sempre dentro da mesma temporada de benchmark.

### Aparência e rotina de alongamento

Em **Dados e ajustes → Aparência** dá para escolher modo escuro, claro ou igual ao sistema, e uma de 8 cores de destaque (o botão de sol/lua na barra lateral troca o modo rápido). A rotina de alongamento do Painel vem como sugestão base: no **Guia Completo** dá para editar os exercícios, as séries e os dias de cada bloco pós-jogo, ou voltar para a sugestão.

### Sincronizar entre aparelhos (PC e celular)

Em **Dados e ajustes → Sincronizar entre aparelhos**, o primeiro aparelho cria uma frase secreta (5 grupos de 4 letras e números) e os outros entram com a mesma frase. O backup é comprimido e criptografado no navegador (AES-GCM, chave tirada da frase por PBKDF2) e só esse bloco ilegível vai para a nuvem. Cada aparelho guarda a última versão em comum e junta as mudanças dos dois lados (inclusive o que foi apagado). A leitura das pastas dos aim trainers continua só no PC.

Quem publica uma cópia do site precisa ligar um namespace **KV** ao projeto do Cloudflare Pages com o nome de variável `SYNC` (Configurações → Vinculações). O servidor é só [functions/api/sync/[id].ts](functions/api/sync/[id].ts). Sem o KV, o resto do site funciona normal e o cartão avisa que a sincronização não está configurada.

## Rodar no seu computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # gera o site em dist/
```

Para testar a sincronização localmente: `npm run build && npx wrangler pages dev ./dist --kv SYNC`.

## Formato dos dados

O backup é um JSON documentado em [docs/formato-dados.md](docs/formato-dados.md). Qualquer programa pode ler e escrever nesse formato.

## Licença e créditos

Código sob licença MIT (veja `LICENSE`). Cenários de aquecimento baseados nas rotinas da comunidade Voltaic. Notas de corte e categorias dos cenários de benchmark vêm das planilhas públicas dos [Voltaic x KovaaK's Benchmarks](https://discord.gg/voltaic).

ValkAim não é endossado pela Riot Games e não reflete as opiniões ou visões da Riot Games ou de qualquer pessoa oficialmente envolvida na produção ou gerenciamento das propriedades da Riot Games. Riot Games e todas as propriedades associadas são marcas comerciais ou registradas da Riot Games, Inc.
