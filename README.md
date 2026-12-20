# Natal Exagerado

Um globo de neve com uma vila inteira dentro. Grave um nome na placa, escolha o tamanho do exagero e mande por link.

**[Abrir o site](https://guifami.github.io/snow-globe-web/)**

![O globo de neve sobre uma mesa de Natal, com um nome gravado na placa de latão e escrito com neve dentro do vidro, no computador e no celular](docs/screen.jpg)

- **Escreva um nome.** Ele é gravado na placa de latão, e a neve escreve também.
- **Arraste o globo** para girar a vila. No celular, dá para chacoalhar o aparelho.
- **Escolha o exagero**, de "Discreto" a "Visto do espaço". Cada passo acende mais luzes e acrescenta coisas: trem, roda-gigante, trenó, balões, fogos e neve dourada.
- **Dê corda na música.** São três canções antigas, tocadas na hora pelo navegador. As luzes seguem o ritmo, e a orquestra cresce com o exagero.
- **Mande para alguém.** Quem recebe encontra o vidro congelado, limpa com o dedo e vê tudo acender, com o nome na neve e o seu recado.

O recado viaja dentro do próprio link, depois do `#`. Essa parte o navegador não envia a nenhum servidor.

## O que é foto e o que é ao vivo

| Calculado antes, no estúdio             | Calculado na hora, no navegador                                      |
| --------------------------------------- | -------------------------------------------------------------------- |
| A sala, a mesa e a base do globo        | O vidro, a água e tudo o que está dentro                             |
| Uma foto para cada conjunto de lâmpadas | A mistura dessas fotos, que faz a lareira tremer e as luzes piscarem |
| Quanta luz chega a cada ponto da vila   | Neve, gelo, fogos, trem, roda-gigante e trenó                        |
|                                         | O nome gravado na placa                                              |

Nenhuma foto, modelo ou textura foi baixado. O estúdio é um programa deste repositório: ele monta a sala com geometria feita por código e segue o caminho de cada raio de luz. Como luz se soma, a página liga e desliga cada lâmpada somando fotos, sem refazer a conta.

## Como o globo funciona

**A água entorta a imagem.** Um ponto dentro do globo aparece fora do lugar. Para cada um dos 232 mil pontos da vila, a placa de vídeo procura onde, no vidro, a luz daquele ponto vira na direção do olho (lei de Snell). Por isso as casas ficam aumentadas e se deformam perto da borda.

**A sala aparece de cabeça para baixo.** Cada pixel do vidro calcula o raio que entra, atravessa a água, sai do outro lado e encontra a sala.

**A neve segue a água.** São até 5.600 flocos. Uma chacoalhada faz a água girar, o giro perde força e a neve cai. Para escrever, parte dos flocos recebe um lugar nas letras.

**O gelo é uma máscara.** O dedo apaga a máscara, e o desenho dos cristais decide onde o gelo some primeiro.

## Arquitetura

```mermaid
flowchart LR
    subgraph app [src/app]
        Telas[features<br/>palco, oficina, cartão e chegada] --> Estado[state<br/>Desk e Show]
        Estado --> Dominio[domain<br/>neve, luzes, gelo, música e presente]
        Estado --> Portas[[ports]]
        Telas --> Portas
        Adaptadores[infrastructure<br/>Web Audio, sensores e compartilhamento] -.implementam.-> Portas
    end
    Cena[src/scene<br/>Three.js e GLSL] -.implementa Theater.-> Portas
    Estudio[studio<br/>path tracing em WebGPU] ==>|fotos| Publico[(public)]
    Estudio ==>|vila iluminada| Publico
    Publico --> Cena
    Medidas[measures.ts<br/>lente e medidas do globo] --> Cena
    Medidas --> Estudio
```

A cada quadro, o `Show` diz como está tudo: luzes, flocos, brinquedos e posição do globo. A cena só desenha. O domínio não conhece Angular, Three.js nem o navegador. A cena e o estúdio usam o mesmo arquivo de medidas, e é isso que faz o globo ao vivo encaixar na foto.

| Pasta                    | Conteúdo                                                                      |
| ------------------------ | ----------------------------------------------------------------------------- |
| `src/app/domain`         | Neve, letras, fogos, luzes, gelo, partituras e o presente dentro do link      |
| `src/app/ports`          | Contratos: palco, orquestra, sensor, correio e tipografia                     |
| `src/app/infrastructure` | Implementações com recursos do navegador                                      |
| `src/app/state`          | `Desk`, a mesa onde o presente é feito e aberto, e `Show`, que dirige o globo |
| `src/app/features`       | Palco, oficina, seletor de exagero, cartão e chegada                          |
| `src/scene`              | Vidro, água, vila, neve, gelo e filme                                         |
| `studio`                 | A sala, a mesa e a vila, e o programa que fotografa tudo                      |

## Tecnologias

| Tecnologia           | Uso                                                                |
| -------------------- | ------------------------------------------------------------------ |
| Angular 21           | Componentes standalone, signals e detecção de mudanças sem Zone.js |
| Three.js e GLSL      | Globo ao vivo em WebGL 2                                           |
| three-gpu-pathtracer | Fotos e luz da vila, em WebGPU                                     |
| Open Image Denoise   | Limpeza do ruído das fotos                                         |
| Web Audio API        | Caixinha de música, cordas e guizos                                |
| Vitest               | Testes de unidade e de tela                                        |
| Docker e nginx       | Build e entrega da página                                          |
| GitHub Actions       | Testes, build e publicação                                         |

## Rodar

Com Docker:

```bash
docker compose up --build
```

Abra http://localhost:8080.

Sem Docker, com Node 24:

```bash
npm ci
npm start
```

Abra http://localhost:4200.

### Fotografar de novo

As fotos e a vila já estão no repositório. Para refazer, é preciso ter o Chrome e uma placa de vídeo. As fotos levam cerca de 45 minutos em um Mac com chip Apple.

```bash
npm run studio -- models
npm run studio -- photos
```

Para só dar uma olhada na sala, com menos qualidade (a imagem sai em `studio/out`):

```bash
npm run studio -- proof frame=wide samples=48 name=teste
```

## Testes

```bash
npm run test:ci
```

O comando falha se a cobertura de `src/app` ficar abaixo de 100% em instruções, ramos, funções ou linhas. A cena em `src/scene` e o estúdio ficam fora dessa conta, porque precisam de uma placa de vídeo para rodar.

## Músicas

Todas em domínio público: _Noite Feliz_ (Franz Xaver Gruber, 1818), _Bate o Sino_ (_Jingle Bells_, James Lord Pierpont, 1857) e _Pinheirinho_ (_O Tannenbaum_, letra de Ernst Anschütz, 1824, sobre melodia popular).
