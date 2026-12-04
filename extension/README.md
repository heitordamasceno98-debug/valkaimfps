# Extensão ValkAim — Sincronização VALOX

Extensão Manifest V3 para Google Chrome e Microsoft Edge. A extensão acompanha, localmente no navegador, chamadas de dados que o próprio VALOX faz durante o uso da conta.

## Instalação

1. Extraia a pasta `valkaim-valox-sync-extension` do ZIP para um local permanente.
2. No Chrome, abra `chrome://extensions`. No Edge, abra `edge://extensions`.
3. Ative **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta extraída que contém o arquivo `manifest.json`.
6. Mantenha a extensão ativada. Não é necessário informar usuário ou senha do VALOX.
7. Entre no VALOX normalmente e navegue pela conta, abra os exercícios/treinos e conclua um exercício.
8. Abra o ícone da extensão para conferir o painel de diagnóstico. Abra o ValkAim em `https://valkaimfps.vercel.app/` para importar resultados reconhecidos em **Treinamento VALOX → Histórico**.

## Como funciona

A extensão observa respostas JSON e corpos JSON de chamadas `fetch` e `XMLHttpRequest` feitas pelo próprio domínio do VALOX e seus subdomínios. Se encontrar um registro que contenha campos reconhecíveis de exercício e pontuação, coloca apenas esses campos em uma fila local e os envia ao ValkAim quando ele estiver aberto.

O painel mostra rotas, métodos e nomes dos campos observados. Esses diagnósticos são armazenados localmente e não incluem valores das respostas.

## Privacidade

- Não solicita, lê ou armazena senha, cookies, cabeçalhos de autenticação ou tokens.
- Não transmite respostas completas da conta para outro serviço.
- Guarda apenas diagnósticos estruturais e os campos de resultado reconhecidos.
- A fila fica no armazenamento local da extensão neste navegador.
- Os resultados reconhecidos são enviados somente ao ValkAim em `https://valkaimfps.vercel.app/`.

## Limitações

O formato da API privada da conta VALOX ainda precisa ser confirmado com o uso real no navegador. Se os dados da conta vierem em um formato diferente dos campos comuns de pontuação, o painel mostrará os endpoints e nomes de campos observados para que possamos ajustar o mapeamento. Não há garantia de sincronização de todos os resultados até essa validação.

Resultados que a própria conta VALOX marca como expirados ou inválidos podem não estar disponíveis para recuperação automática.
