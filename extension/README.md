# Extensão ValkAim — Sincronização VALOX

Extensão Manifest V3 para Chrome e Edge. A extensão acompanha localmente as respostas JSON que o próprio VALOX entrega ao navegador, sem capturar ou exportar credenciais.

## Instalação

1. Remova a versão antiga da extensão e extraia o ZIP da versão atual.
2. Abra `chrome://extensions` (ou `edge://extensions`).
3. Ative o **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação** e selecione a pasta que contém `manifest.json`.
5. Entre normalmente na sua conta VALOX e navegue pelos treinos/histórico.
6. Abra o ícone da extensão para conferir a estrutura interna dos dados observados.
7. Abra o ValkAim em `https://valkaimfps.vercel.app/` para receber os resultados identificados.

## Captura e segurança

- A extensão não solicita nem lê senhas, cookies, cabeçalhos de autorização ou tokens.
- O painel de diagnóstico guarda somente caminhos, métodos, nomes de campos, tipos e comprimentos de arrays — nunca os valores retornados.
- A extensão não importa respostas de leitura pública do leaderboard nem o endpoint agregado `workshop-summary` como se fosse uma execução individual.
- Só cria um treino automático quando encontra um campo de pontuação acompanhado de um nome de exercício reconhecível.
- Os campos de resultado identificados ficam em uma fila local e são enviados ao ValkAim.

## Diagnóstico

O endpoint `run-history/workshop-summary` devolve um envelope com `code`, `data`, `msg` e `local`. O painel mostra agora caminhos internos como `data...` e tipos de campos, para que o formato real de cada execução possa ser mapeado sem expor os valores privados.

Os formatos privados da API do VALOX ainda precisam ser confirmados com uma resposta real da conta. Se os registros estiverem em outro endpoint ou usarem identificadores que precisem de uma tabela de nomes, o mapeamento poderá ser ajustado a partir do diagnóstico.
