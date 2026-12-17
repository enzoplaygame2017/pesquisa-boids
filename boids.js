const canvas = document.getElementById("tela");
const ctx = canvas.getContext("2d");

function ajustarTamanhoCanvas() {
  const rect = canvas.getBoundingClientRect();

  canvas.width = Math.round(rect.width);
  canvas.height = Math.round(rect.height);
}

ajustarTamanhoCanvas();
window.addEventListener("resize", ajustarTamanhoCanvas);

// Imagem do tamanduá no cursor
const imgTamandua = new Image();
imgTamandua.src = "tamandua.png";

// Configurações ativas da simulação
const config = {
  quantidade: 180,
  velocidade: 2.5,
  tamanho: 4,
  raioVisao: 45,
  alinhamento: 0.4,
  coesao: 0.3,
  separacao: 1.3,
  medo: 6.0,
  feromonio: 3.2,
  mostrarVisao: true,
  predadorAtivo: true,
  mostrarFeromonio: true,
  tipoVisual: "formiga",
};

// Predefinições calibradas
const presets = {
  cardume: {
    tipoVisual: "peixe",
    quantidade: 140,
    tamanho: 5,
    velocidade: 3.5,
    raioVisao: 75,
    alinhamento: 2.2,
    coesao: 1.5,
    separacao: 1.2,
    feromonio: 0,
    mostrarFeromonio: false,
  },
  passaros: {
    tipoVisual: "passaro",
    quantidade: 70,
    tamanho: 5,
    velocidade: 4.5,
    raioVisao: 110,
    alinhamento: 1.8,
    coesao: 1.1,
    separacao: 2.2,
    feromonio: 0,
    mostrarFeromonio: false,
  },
  formigas: {
    tipoVisual: "formiga",
    quantidade: 180,
    tamanho: 4,
    velocidade: 2.5,
    raioVisao: 45,
    alinhamento: 0.4,
    coesao: 0.3,
    separacao: 1.3,
    feromonio: 3.2,
    mostrarFeromonio: true,
  },
  enxame: {
    tipoVisual: "abelha",
    quantidade: 110,
    tamanho: 5,
    velocidade: 4.0,
    raioVisao: 90,
    alinhamento: 0.0,
    coesao: 2.5,
    separacao: 1.8,
    feromonio: 0,
    mostrarFeromonio: false,
  },
  redemoinho: {
    tipoVisual: "peixe",
    quantidade: 120,
    tamanho: 5,
    velocidade: 3.0,
    raioVisao: 65,
    alinhamento: 1.2,
    coesao: 2.4,
    separacao: 1.6,
    feromonio: 0.5,
    mostrarFeromonio: false,
  },
  multidao: {
    tipoVisual: "triangulo",
    quantidade: 280,
    tamanho: 9,
    velocidade: 2.5,
    raioVisao: 40,
    alinhamento: 0.0,
    coesao: 0.0,
    separacao: 2.5,
    feromonio: 0,
    mostrarFeromonio: false,
  },
};

const feromonios = [];

const mouse = {
  x: -1000,
  y: -1000,
  vx: 0,
  dentroDaTela: false,
  raioPerigo: 120,
  olhandoDireita: true,
};


function ajustarTamanhoCanvas() {
  const rect = canvas.getBoundingClientRect();

  canvas.width = Math.round(rect.width);
  canvas.height = Math.round(rect.height);
}

ajustarTamanhoCanvas();
window.addEventListener("resize", ajustarTamanhoCanvas);

// Controle do tamanduá com mouse ou toque
let arrastando = false;

function moverTamandua(x, y) {
  const rect = canvas.getBoundingClientRect();

  const novoX = (x - rect.left) * (canvas.width / rect.width);
  const novoY = (y - rect.top) * (canvas.height / rect.height);

  mouse.vx = novoX - mouse.x;

  if (mouse.vx > 0.5) mouse.olhandoDireita = true;
  if (mouse.vx < -0.5) mouse.olhandoDireita = false;

  mouse.x = novoX;
  mouse.y = novoY;
  mouse.dentroDaTela = true;
}

// Mouse
canvas.addEventListener("mousemove", (e) => {
  moverTamandua(e.clientX, e.clientY);
});

// Toque inicial
canvas.addEventListener("touchstart", (e) => {
  e.preventDefault();
  const toque = e.touches[0];
  moverTamandua(toque.clientX, toque.clientY);
}, { passive: false });

// Dedo deslizando
canvas.addEventListener("touchmove", (e) => {
  e.preventDefault();
  const toque = e.touches[0];
  moverTamandua(toque.clientX, toque.clientY);
}, { passive: false });


function limitarVetor(vx, vy, maximo) {
  const magSq = vx * vx + vy * vy;
  if (magSq > maximo * maximo && magSq > 0) {
    const magnitude = Math.sqrt(magSq);
    return {
      x: (vx / magnitude) * maximo,
      y: (vy / magnitude) * maximo,
    };
  }
  return { x: vx, y: vy };
}

// 1. CLASSE BOID
class Boid {
  constructor() {
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * canvas.height;

    const angulo = Math.random() * Math.PI * 2;
    this.vx = Math.cos(angulo) * config.velocidade;
    this.vy = Math.sin(angulo) * config.velocidade;

    this.ax = 0;
    this.ay = 0;
    this.forcaMaxima = 0.08;
    this.velocidadeAtual = config.velocidade;
    this.centroMassa = null;
    this.contadorPasso = Math.floor(Math.random() * 15);
    this.vizinhosAtuais = 0;
  }

  aplicarRegras(bando) {
    this.velocidadeAtual = config.velocidade;

    let somaAliX = 0,
      somaAliY = 0;
    let somaCoeX = 0,
      somaCoeY = 0;
    let somaSepX = 0,
      somaSepY = 0;

    let totalVisao = 0;
    let totalSeparacao = 0;

    // Usa distância ao quadrado nos loops para máxima performance
    const raioVisaoSq = config.raioVisao * config.raioVisao;
    const raioSeparacao = config.raioVisao * 0.5;
    const raioSeparacaoSq = raioSeparacao * raioSeparacao;

    for (let outro of bando) {
      if (outro === this) continue;

      const dx = outro.x - this.x;
      const dy = outro.y - this.y;
      const distSq = dx * dx + dy * dy;

      if (distSq < raioVisaoSq) {
        somaAliX += outro.vx;
        somaAliY += outro.vy;
        somaCoeX += outro.x;
        somaCoeY += outro.y;
        totalVisao++;

        if (distSq < raioSeparacaoSq && distSq > 0) {
          const distancia = Math.sqrt(distSq);
          somaSepX += (this.x - outro.x) / distancia;
          somaSepY += (this.y - outro.y) / distancia;
          totalSeparacao++;
        }
      }
    }

    this.vizinhosAtuais = totalVisao;

    // 1. Alinhamento
    if (totalVisao > 0) {
      let desejadoX = somaAliX / totalVisao;
      let desejadoY = somaAliY / totalVisao;
      const mag = Math.hypot(desejadoX, desejadoY);
      if (mag > 0) {
        desejadoX = (desejadoX / mag) * config.velocidade;
        desejadoY = (desejadoY / mag) * config.velocidade;
      }
      const forca = limitarVetor(
        desejadoX - this.vx,
        desejadoY - this.vy,
        this.forcaMaxima,
      );
      this.ax += forca.x * config.alinhamento;
      this.ay += forca.y * config.alinhamento;
    }

    // 2. Coesão
    if (totalVisao > 0) {
      const centroX = somaCoeX / totalVisao;
      const centroY = somaCoeY / totalVisao;
      this.centroMassa = { x: centroX, y: centroY };

      let desejadoX = centroX - this.x;
      let desejadoY = centroY - this.y;
      const mag = Math.hypot(desejadoX, desejadoY);
      if (mag > 0) {
        desejadoX = (desejadoX / mag) * config.velocidade;
        desejadoY = (desejadoY / mag) * config.velocidade;
      }
      const forca = limitarVetor(
        desejadoX - this.vx,
        desejadoY - this.vy,
        this.forcaMaxima,
      );
      this.ax += forca.x * config.coesao;
      this.ay += forca.y * config.coesao;
    } else {
      this.centroMassa = null;
    }

    // 3. Separação
    if (totalSeparacao > 0) {
      let desejadoX = somaSepX / totalSeparacao;
      let desejadoY = somaSepY / totalSeparacao;
      const mag = Math.hypot(desejadoX, desejadoY);
      if (mag > 0) {
        desejadoX = (desejadoX / mag) * config.velocidade;
        desejadoY = (desejadoY / mag) * config.velocidade;
      }
      const forca = limitarVetor(
        desejadoX - this.vx,
        desejadoY - this.vy,
        this.forcaMaxima,
      );
      this.ax += forca.x * config.separacao;
      this.ay += forca.y * config.separacao;
    }

    // 4. Feromônios (otimizado com distSq)
    if (config.feromonio > 0 && feromonios.length > 0) {
      let somaFeroX = 0,
        somaFeroY = 0;
      let pesoTotal = 0;
      const raioFeroMaxSq = (config.raioVisao * 0.8) ** 2;

      for (let f of feromonios) {
        const dx = f.x - this.x;
        const dy = f.y - this.y;
        const distSq = dx * dx + dy * dy;

        if (distSq < raioFeroMaxSq && distSq > 25) {
          if (dx * this.vx + dy * this.vy > 0) {
            somaFeroX += f.x * f.vida;
            somaFeroY += f.y * f.vida;
            pesoTotal += f.vida;
          }
        }
      }

      if (pesoTotal > 0) {
        const alvoX = somaFeroX / pesoTotal;
        const alvoY = somaFeroY / pesoTotal;
        let desejadoX = alvoX - this.x;
        let desejadoY = alvoY - this.y;

        const mag = Math.hypot(desejadoX, desejadoY);
        if (mag > 0) {
          desejadoX = (desejadoX / mag) * config.velocidade;
          desejadoY = (desejadoY / mag) * config.velocidade;
        }

        const forca = limitarVetor(
          desejadoX - this.vx,
          desejadoY - this.vy,
          this.forcaMaxima,
        );
        this.ax += forca.x * config.feromonio;
        this.ay += forca.y * config.feromonio;
      }
    }

    // 5. Fuga do Tamanduá
    this.fugirPredador();
  }

  fugirPredador() {
    if (config.predadorAtivo && mouse.dentroDaTela && config.medo > 0) {
      const dx = this.x - mouse.x;
      const dy = this.y - mouse.y;
      const distSq = dx * dx + dy * dy;
      const raioPerigoSq = mouse.raioPerigo * mouse.raioPerigo;

      if (distSq < raioPerigoSq && distSq > 0) {
        this.velocidadeAtual = Math.max(config.velocidade, config.medo);

        const dist = Math.sqrt(distSq);
        const desejadoX = (dx / dist) * this.velocidadeAtual;
        const desejadoY = (dy / dist) * this.velocidadeAtual;

        const forca = limitarVetor(
          desejadoX - this.vx,
          desejadoY - this.vy,
          this.forcaMaxima * 2.5,
        );
        this.ax += forca.x * config.medo;
        this.ay += forca.y * config.medo;
      }
    }
  }

  atualizar() {
    this.vx += this.ax;
    this.vy += this.ay;

    const mag = Math.hypot(this.vx, this.vy);
    if (mag > 0) {
      this.vx = (this.vx / mag) * this.velocidadeAtual;
      this.vy = (this.vy / mag) * this.velocidadeAtual;
    }

    this.x += this.vx;
    this.y += this.vy;

    this.ax = 0;
    this.ay = 0;

    // Solta gota de feromônio de forma leve
    this.contadorPasso++;
    if (
      config.feromonio > 0 &&
      this.contadorPasso % 15 === 0 &&
      feromonios.length < 400
    ) {
      const dx = this.x - mouse.x;
      const dy = this.y - mouse.y;
      const emPanico =
        config.predadorAtivo &&
        mouse.dentroDaTela &&
        dx * dx + dy * dy < mouse.raioPerigo * mouse.raioPerigo;

      if (!emPanico) {
        feromonios.push({ x: this.x, y: this.y, vida: 1.0 });
      }
    }

    if (this.x > canvas.width) this.x = 0;
    if (this.x < 0) this.x = canvas.width;
    if (this.y > canvas.height) this.y = 0;
    if (this.y < 0) this.y = canvas.height;
  }

  desenhar(ehDestaque = false) {
    const destaque = ehDestaque && config.mostrarVisao;

    if (destaque) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, config.raioVisao, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0, 120, 255, 0.08)";
      ctx.fill();
      ctx.strokeStyle = "rgba(0, 120, 255, 0.3)";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(this.x, this.y, config.raioVisao * 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 50, 50, 0.4)";
      ctx.stroke();

      if (this.centroMassa) {
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.centroMassa.x, this.centroMassa.y);
        ctx.strokeStyle = "#2a9d8f";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.arc(this.centroMassa.x, this.centroMassa.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#2a9d8f";
        ctx.fill();
      }
    }

    const angulo = Math.atan2(this.vy, this.vx);
    const tam = config.tamanho;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(angulo);

    if (config.tipoVisual === "peixe") {
      ctx.fillStyle = destaque ? "#e63946" : "#0077b6";
      const abano = Math.sin((this.x + this.y) * 0.25) * (tam * 0.35);
      ctx.beginPath();
      ctx.moveTo(-tam * 0.6, 0);
      ctx.lineTo(-tam * 1.4, -tam * 0.5 + abano);
      ctx.lineTo(-tam * 1.4, tam * 0.5 + abano);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(0, 0, tam * 1.0, tam * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (config.tipoVisual === "passaro") {
      ctx.fillStyle = destaque ? "#e63946" : "#2b2d42";
      const baterAsa = Math.sin((this.x + this.y) * 0.2) * (tam * 0.3);

      ctx.beginPath();
      ctx.moveTo(tam * 1.1, 0);
      ctx.lineTo(-tam * 0.6, -tam * 1.1 + baterAsa);
      ctx.lineTo(-tam * 0.2, 0);
      ctx.lineTo(-tam * 0.6, tam * 1.1 - baterAsa);
      ctx.closePath();
      ctx.fill();
    } else if (config.tipoVisual === "abelha") {
      ctx.fillStyle = destaque ? "#e63946" : "#ffb703";
      ctx.beginPath();
      ctx.ellipse(0, 0, tam * 0.85, tam * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#111";
      ctx.fillRect(-tam * 0.3, -tam * 0.45, tam * 0.2, tam * 0.9);
      ctx.fillRect(tam * 0.1, -tam * 0.45, tam * 0.2, tam * 0.9);

      const vibra = Math.sin(Date.now() * 0.08) * (tam * 0.2);
      ctx.fillStyle = "rgba(200, 230, 255, 0.7)";
      ctx.beginPath();
      ctx.ellipse(
        0,
        -tam * 0.6 + vibra,
        tam * 0.3,
        tam * 0.5,
        0.3,
        0,
        Math.PI * 2,
      );
      ctx.ellipse(
        0,
        tam * 0.6 - vibra,
        tam * 0.3,
        tam * 0.5,
        -0.3,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    } else if (config.tipoVisual === "formiga") {
      const cor = destaque ? "#e63946" : "#3d1c04";
      ctx.fillStyle = cor;
      ctx.strokeStyle = cor;
      ctx.lineWidth = Math.max(1, tam * 0.18);

      const passo = Math.sin((this.x + this.y) * 0.3) * (tam * 0.25);
      ctx.beginPath();
      ctx.moveTo(tam * 0.2, 0);
      ctx.lineTo(tam * 0.5 + passo, -tam * 0.8);
      ctx.moveTo(tam * 0.2, 0);
      ctx.lineTo(tam * 0.5 - passo, tam * 0.8);
      ctx.moveTo(-tam * 0.1, 0);
      ctx.lineTo(-tam * 0.1 - passo, -tam * 0.9);
      ctx.moveTo(-tam * 0.1, 0);
      ctx.lineTo(-tam * 0.1 + passo, tam * 0.9);
      ctx.moveTo(-tam * 0.4, 0);
      ctx.lineTo(-tam * 0.8 + passo, -tam * 0.8);
      ctx.moveTo(-tam * 0.4, 0);
      ctx.lineTo(-tam * 0.8 - passo, tam * 0.8);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(tam * 0.8, -tam * 0.15);
      ctx.lineTo(tam * 1.3, -tam * 0.5);
      ctx.moveTo(tam * 0.8, tam * 0.15);
      ctx.lineTo(tam * 1.3, tam * 0.5);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(-tam * 0.75, 0, tam * 0.55, tam * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-tam * 0.05, 0, tam * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tam * 0.55, 0, tam * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(tam, 0);
      ctx.lineTo(-tam / 2, tam / 2);
      ctx.lineTo(-tam / 2, -tam / 2);
      ctx.closePath();

      ctx.fillStyle = destaque ? "#e63946" : "#222";
      ctx.fill();
    }

    ctx.restore();
  }
}

// 2. FEROMÔNIOS E TAMANDUÁ
function atualizarFeromonios() {
  for (let i = feromonios.length - 1; i >= 0; i--) {
    const f = feromonios[i];
    f.vida -= 0.008;

    if (f.vida <= 0) {
      feromonios.splice(i, 1);
      continue;
    }

    if (config.mostrarFeromonio) {
      ctx.fillStyle = `rgba(180, 120, 40, ${f.vida * 0.4})`;
      ctx.fillRect(f.x - 1.5, f.y - 1.5, 3, 3);
    }
  }
}

function desenharTamandua() {
  if (!config.predadorAtivo || !mouse.dentroDaTela) return;

  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, mouse.raioPerigo, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 80, 0, 0.06)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 80, 0, 0.3)";
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  const largura = 75;
  const altura = 70;

  ctx.save();
  ctx.translate(mouse.x, mouse.y);

  if (!mouse.olhandoDireita) {
    ctx.scale(-1, 1);
  }

  const inclinacao = Math.min(Math.abs(mouse.vx) * 0.015, 0.25);
  ctx.rotate(inclinacao);

  if (imgTamandua.complete && imgTamandua.naturalWidth > 0) {
    ctx.drawImage(imgTamandua, -largura / 2, -altura / 2, largura, altura);
  }

  ctx.restore();
}

// 3. MÉTRICAS CIENTÍFICAS E FPS
let frameContador = 0;
let ultimoTempo = performance.now();

function atualizarMetricas() {
  frameContador++;
  if (frameContador % 10 !== 0 || bando.length === 0) return;

  const agora = performance.now();
  const segundosPassados = (agora - ultimoTempo) / 1000;
  const fpsAtual = Math.round(10 / segundosPassados);
  ultimoTempo = agora;

  let somaDirX = 0,
    somaDirY = 0;
  let centroGlobalX = 0,
    centroGlobalY = 0;
  let somaVizinhos = 0;

  for (let b of bando) {
    const mag = Math.hypot(b.vx, b.vy);
    if (mag > 0) {
      somaDirX += b.vx / mag;
      somaDirY += b.vy / mag;
    }

    centroGlobalX += b.x;
    centroGlobalY += b.y;
    somaVizinhos += b.vizinhosAtuais || 0;
  }

  const polarizacao = Math.hypot(somaDirX, somaDirY) / bando.length;
  const polPorcentagem = Math.round(polarizacao * 100);

  centroGlobalX /= bando.length;
  centroGlobalY /= bando.length;

  let somaDistancias = 0;
  for (let b of bando) {
    somaDistancias += Math.hypot(b.x - centroGlobalX, b.y - centroGlobalY);
  }
  const dispersaoMedia = Math.round(somaDistancias / bando.length);
  const mediaVizinhos = (somaVizinhos / bando.length).toFixed(1);

  document.getElementById("met-pol").textContent = polPorcentagem + "%";
  document.getElementById("barra-pol").style.width = polPorcentagem + "%";
  document.getElementById("met-disp").textContent = dispersaoMedia + " px";
  document.getElementById("met-viz").textContent = mediaVizinhos;
  document.getElementById("met-fps").textContent = fpsAtual + " FPS";
}

// 4. GERENCIAMENTO DO BANDO
const bando = [];

function ajustarQuantidadeBando(novaQtd) {
  while (bando.length < novaQtd) bando.push(new Boid());
  while (bando.length > novaQtd) bando.pop();
}
ajustarQuantidadeBando(config.quantidade);

// 5. SINCRONIZAÇÃO E EVENTOS DOS SLIDERS
const mapaSliders = [
  {
    slider: "slider-qtd",
    texto: "val-qtd",
    prop: "quantidade",
    decimais: 0,
    acao: ajustarQuantidadeBando,
  },
  { slider: "slider-vel", texto: "val-vel", prop: "velocidade", decimais: 1 },
  { slider: "slider-tam", texto: "val-tam", prop: "tamanho", decimais: 0 },
  {
    slider: "slider-visao",
    texto: "val-visao",
    prop: "raioVisao",
    decimais: 0,
  },
  { slider: "slider-ali", texto: "val-ali", prop: "alinhamento", decimais: 1 },
  { slider: "slider-coe", texto: "val-coe", prop: "coesao", decimais: 1 },
  { slider: "slider-sep", texto: "val-sep", prop: "separacao", decimais: 1 },
  { slider: "slider-fero", texto: "val-fero", prop: "feromonio", decimais: 1 },
  { slider: "slider-medo", texto: "val-medo", prop: "medo", decimais: 1 },
];

function atualizarSlidersPeloConfig() {
  for (let item of mapaSliders) {
    const elSlider = document.getElementById(item.slider);
    const elTexto = document.getElementById(item.texto);
    const valorAtual = config[item.prop];

    if (elSlider && elTexto) {
      elSlider.value = valorAtual;
      elTexto.textContent =
        item.decimais > 0 ? valorAtual.toFixed(item.decimais) : valorAtual;
    }
  }

  document.getElementById("check-debug").checked = config.mostrarVisao;
  document.getElementById("check-fero").checked = config.mostrarFeromonio;
  document.getElementById("check-predador").checked = config.predadorAtivo;
}

for (let item of mapaSliders) {
  const elSlider = document.getElementById(item.slider);
  if (!elSlider) continue;

  elSlider.addEventListener("input", (e) => {
    const novoValor = Number(e.target.value);
    config[item.prop] = novoValor;
    document.getElementById(item.texto).textContent =
      item.decimais > 0 ? novoValor.toFixed(item.decimais) : novoValor;

    if (item.acao) item.acao(novoValor);
  });
}

document.getElementById("check-debug").addEventListener("change", (e) => {
  config.mostrarVisao = e.target.checked;
});

document.getElementById("check-fero").addEventListener("change", (e) => {
  config.mostrarFeromonio = e.target.checked;
});

document.getElementById("check-predador").addEventListener("change", (e) => {
  config.predadorAtivo = e.target.checked;
  canvas.style.cursor = config.predadorAtivo ? "none" : "default";
});

function aplicarPreset(nome) {
  if (!presets[nome]) return;
  Object.assign(config, presets[nome]);
  feromonios.length = 0;
  ajustarQuantidadeBando(config.quantidade);
  atualizarSlidersPeloConfig();
}

// Inicia com o cenário de formigas
aplicarPreset("formigas");

// 6. LOOP DE ANIMAÇÃO
function animar() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  atualizarFeromonios();

  for (let i = 0; i < bando.length; i++) {
    bando[i].aplicarRegras(bando);
    bando[i].atualizar();
    bando[i].desenhar(i === 0);
  }

  desenharTamandua();
  atualizarMetricas();

  requestAnimationFrame(animar);
}

animar();
