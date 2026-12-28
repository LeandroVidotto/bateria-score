# Bateria Score

Editor de partitura para bateria que funciona no iPhone como app (PWA).

**Instalar:** abra https://raw.githack.com/LeandroVidotto/bateria-score/main/index.html no Safari do iPhone e toque em
**Compartilhar › Adicionar à Tela de Início**.

**Atualizar:** o app confere sozinho se há versão nova (ao abrir e ao voltar para ele) e mostra o aviso **Atualizar**.
Também dá para procurar em **Biblioteca › Versão do app › Procurar atualização**. Cada versão nova muda o número em `sw.js` (`CACHE`) e `APP_VERSION` no `index.html`.

Recursos: figuras da semibreve à semifusa, pontos de aumento, pausas, quiálteras (3:2, 2:3, 4:3, 5:4, 6:4, 7:4, 9:8),
fórmulas de compasso (incluindo C e ¢), notas fantasma, acento e marcato, flam, drag, buzz roll, manulação, ritornelos
e impressão em PDF (A4 ou Carta). Funciona sem internet; as partituras ficam salvas no aparelho.

**Áudio:** toque ▶ para ouvir com sons gravados de bateria acústica, ou use **Exportar › Ritmo em MP3** para gerar e enviar o MP3.
**Vídeo:** **Exportar › Vídeo com baterista (MP4)** gera um vídeo 16:9 com o baterista 3D tocando as notas da partitura no andamento (as mesmas mãos, acentos, toques, aro, bumbo e pé do chimbal), com troca de câmera no tempo, a partitura com cursor e o kit 3D visto de cima acendendo cada nota com a cor da mão. Dá para escolher as peças (kit inteiro ou uma peça só, com a câmera perto das mãos ou dos pés) e o tipo de troca de câmera. O vídeo é feito no próprio aparelho; no iPhone, iPad e Safari do Mac ele sai em .mov com o mesmo som do MP3, sem compressão, que o iPhone sempre toca.

**Bateria 3D:** o botão do baterista no topo abre uma bateria 3D acima da partitura, num estúdio (ripas de madeira, painéis acústicos, piso de tacos e microfones overhead), com cascos de raiz com degradê preto, caixa preta, peles transparentes nos tons e um prato de efeito com furos. A bateria é um modelo 3D (`bateria-v101.glb`) feito a partir das fotos da bateria do Leandro, com dois tons e splash, cowbell no bumbo, cowbell de pé, pedal duplo e chimbal remoto; se o arquivo não carregar, aparece o kit simples desenhado pelo próprio app. O baterista (`leandro.glb`) tem o rosto, o cabelo e a roupa do Leandro, feitos a partir das fotos dele. Ao tocar, o baterista executa a partitura aberta no tempo: mãos direita e esquerda, acentos, notas fantasma, flam e drag, chimbal fechado, meio aberto e aberto (o pé abre e fecha), pé do chimbal e bumbo. Dá para focar numa peça só (caixa, chimbal, bumbo, condução, tons, surdos) com a câmera nas mãos. Postura e golpes seguem os métodos de bateria: coxas quase paralelas ao chão com o calcanhar abaixo do joelho, baquetas em V de cerca de 90° na caixa, golpes para baixo, para cima e toques (tap) perto dos acentos, com o chicote do Moeller (o antebraço puxa e a baqueta vem atrás), punho e antebraço na linha da baqueta com a palma para baixo, e aro (cross-stick) com a baqueta deitada na pele. No bumbo, o pé toca com o calcanhar levantado (heel-up) no som normal e forte, com o calcanhar apoiado (heel-down) no som baixo, e usa o slide (o pé escorrega na plataforma) em duas notas rápidas seguidas.

Veja os créditos dos sons em [CREDITOS.md](CREDITOS.md).
