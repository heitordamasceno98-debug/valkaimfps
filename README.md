# ValkAim

Painel de rotina e treino de mira para Valorant: diário (sono, água, cardio, alongamento), aquecimento RAMP, importação do KovaaK's, teste de reação, diário de mentalidade, treino de força e um sistema de nível/XP que premia a constância.

**Seus dados ficam no seu navegador.** O ValkAim é um site estático: não tem servidor, login nem banco de dados online. Você baixa seus dados quando quiser num arquivo JSON aberto (ou CSV para Excel/Google Sheets) e carrega de volta em qualquer computador.

## Usar

Abra o site e comece. Para não perder nada:

- **Dados e ajustes → Baixar backup** de vez em quando, ou
- **Dados e ajustes → Salvar sozinho num arquivo** (Chrome/Edge): o app grava num arquivo seu a cada mudança. Deixe esse arquivo numa pasta do Google Drive/OneDrive para ter backup na nuvem.

Limpar os dados do navegador apaga o que está nele. O backup é a sua cópia.

### KovaaK's

Em **Dados e ajustes → Importar do KovaaK's**, escolha a pasta `FPSAimTrainer\stats` (Steam → KovaaK's → Gerenciar → Ver arquivos locais). No Chrome/Edge o app lembra a pasta e basta clicar em "Sincronizar agora". Nos outros navegadores, selecione os arquivos `.csv`. Os arquivos são lidos no seu PC e não são enviados para lugar nenhum.

## Rodar no seu computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # gera o site em dist/
```

## Formato dos dados

O backup é um JSON documentado em [docs/formato-dados.md](docs/formato-dados.md). Qualquer programa pode ler e escrever nesse formato.

## Licença e créditos

Código sob licença MIT (veja `LICENSE`). Cenários de aquecimento baseados nas rotinas da comunidade Voltaic.

ValkAim não é endossado pela Riot Games e não reflete as opiniões ou visões da Riot Games ou de qualquer pessoa oficialmente envolvida na produção ou gerenciamento das propriedades da Riot Games. Riot Games e todas as propriedades associadas são marcas comerciais ou registradas da Riot Games, Inc.
