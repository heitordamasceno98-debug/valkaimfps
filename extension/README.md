# Extensão ValkAim — Sincronização VALOX

Extensão Manifest V3 para Google Chrome e Microsoft Edge. A extensão lê o relatório exibido pelo VALOX depois de concluir um exercício, salva o resultado em uma fila local do navegador e o envia ao ValkAim quando o site estiver aberto.

## Instalação

1. Extraia a pasta `valkaim-valox-sync-extension` do ZIP para um local permanente do computador.
2. No Chrome, abra `chrome://extensions`. No Edge, abra `edge://extensions`.
3. Ative **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta extraída que contém o arquivo `manifest.json`.
6. Mantenha a extensão ativada. Não é necessário informar usuário ou senha do VALOX.
7. Abra o VALOX em `https://valox.gg/aim`, conclua um exercício e aguarde alguns segundos na tela de resultado.
8. Abra ou volte ao [ValkAim](https://valkaimfps.vercel.app/). O resultado pendente será enviado ao histórico em **Treinamento VALOX → Histórico**.

## O que é capturado

A extensão lê o texto do relatório final do exercício. Para o layout **Community Exercise Complete**, reconhece o nome do exercício, a pontuação principal e, quando exibidas, a duração, a precisão, o tempo médio para eliminar, a precisão do primeiro tiro e o flick overshoot.

A pontuação principal é registrada como **pontuação**. As métricas complementares ficam nas observações da sessão.

## Privacidade e limitações

- Não solicita, lê ou armazena a senha do VALOX.
- A fila de resultados fica no armazenamento local da extensão neste navegador.
- Os dados são enviados somente para o ValkAim publicado em `https://valkaimfps.vercel.app/`.
- A extensão depende de o relatório final apresentar os rótulos e valores em texto na página. Se o VALOX alterar a estrutura do relatório, o leitor poderá precisar de ajuste.
- Resultados já enviados são removidos da fila e não são duplicados no ValkAim.

## Diagnóstico

Abra o ícone da extensão para conferir quantos resultados foram capturados e quantos ainda aguardam sincronização. Caso apareça um resultado pendente, abra o ValkAim em uma aba do mesmo navegador.
