// Zion System — app mobile (PWA). Vanilla JS, sem dependências externas.
// Dados no aparelho (localStorage, chave zion-system:v1). Funciona offline.
import { formatar, lerValor } from "./dinheiro.js";
import {
  garantirBanco, salvar, buscarProdutos, estoqueBaixo, autenticar, vendasDoDia, hojeISO,
} from "./dados.js";
import {
  subtotalItem, subtotalVenda, aplicarDesconto, totalPago, troco, podeFinalizar,
  pontosGanhos, resgatePontos, baixarEstoque,
} from "./venda.js";

const PESOS_RAPIDOS = [0.25, 0.5, 1, 2.5, 5, 10];
const METODOS = [
  ["dinheiro", "Dinheiro"], ["pix", "Pix"], ["debito", "Débito"], ["credito", "Crédito"], ["fiado", "Fiado"],
];

const db = garantirBanco(localStorage);
let usuario = null;
let tela = "login";
let venda = null; // {itens:[{produtoId,nome,precoCentavos,quantidade,granel}], pagamentos:[{metodo,valorCentavos}], descontoPct, clienteId, resgatePontos}
let busca = "";
let eventoInstalar = null;

const $ = (sel) => document.querySelector(sel);

function persistir() { salvar(localStorage, db); }
function hoje() { return hojeISO(); }
function produtoPorId(id) { return db.produtos.find((p) => p.id === id); }
function clientePorId(id) { return db.clientes.find((c) => c.id === id); }

function novaVenda() {
  return { itens: [], pagamentos: [], descontoPct: 0, clienteId: null, resgatePontos: 0 };
}

function totaisVenda(v) {
  const subtotal = subtotalVenda(v.itens);
  const promo = descontoPromocao(v.itens);
  const comPromo = subtotal - promo;
  const { desconto, total } = aplicarDesconto(comPromo, v.descontoPct);
  const resgate = v.resgatePontos > 0 ? resgatePontos(pontosDoCliente(v.clienteId), v.resgatePontos) : { pontos: 0, desconto: 0 };
  const totalFinal = Math.max(0, total - resgate.desconto);
  return { subtotal, promo, desconto, resgate: resgate.desconto, pontosResgatados: resgate.pontos, total: totalFinal };
}

function descontoPromocao(itens) {
  let total = 0;
  for (const item of itens) {
    const promo = db.promocoes.find((p) => p.ativa && p.tipo === "categoria" && produtoPorId(item.produtoId)?.categoria === p.alvo);
    if (promo) total += Math.round((subtotalItem(item) * promo.desconto) / 100);
  }
  return total;
}

function pontosDoCliente(clienteId) {
  const c = clienteId ? clientePorId(clienteId) : null;
  return c ? c.pontos : 0;
}

// ---------- navegação ----------
const TELAS_NAV = ["inicio", "estoque", "vender", "vendas", "mais"];
function ir(nova) {
  tela = nova;
  renderizar();
  window.scrollTo(0, 0);
}

function escapar(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// ---------- login ----------
function telaLogin(mensagem = "") {
  const emAppInterno = /WhatsApp|FBAN|FBAV|Instagram|Line|Twitter/i.test(navigator.userAgent);
  return `
  <div class="cartao centro">
    <img class="logo-grande" src="./icon-512.png" alt="Logo Garcia Rações">
    <h1>Garcia Rações</h1>
    <p class="destaque-dourado">Zion System · acesso da loja</p>
    <p class="pequeno">Sua loja inteira. Um único sistema.</p>
  </div>
  ${mensagem ? `<div class="mensagem erro">${escapar(mensagem)}</div>` : ""}
  ${emAppInterno ? `<div class="mensagem info">Você abriu o link dentro de outro app. Para instalar, toque em ⋮ e em “Abrir no Chrome” (Android) ou “Abrir no Safari” (iPhone).</div>` : ""}
  <div class="cartao">
    <h2>Acesse sua conta</h2>
    <form id="form-login">
      <div class="campo"><label for="login-usuario">Usuário</label>
        <input id="login-usuario" autocomplete="username" placeholder="ex.: admin"></div>
      <div class="campo"><label for="login-pin">PIN</label>
        <input id="login-pin" type="password" inputmode="numeric" autocomplete="current-password" placeholder="PIN de 4 dígitos"></div>
      <button class="botao primario grande" type="submit">Entrar</button>
    </form>
    <p class="pequeno" style="margin-top:10px">Demonstração: admin / 1234 · gerente / 2345 · caixa / 3456 · estoquista / 4567. No primeiro acesso, o sistema pede um PIN novo.</p>
  </div>
  <div class="cartao">
    <h2>Instalar no celular</h2>
    <p>Ícone na tela inicial, abre em tela cheia, sem loja de aplicativos.</p>
    <button class="botao grande" id="btn-instalar">Instalar o Zion System</button>
    <p class="pequeno" style="margin-top:10px"><b>Android (Chrome):</b> toque em Instalar, ou no menu ⋮ › Instalar app.<br><b>iPhone (Safari):</b> Compartilhar › Adicionar à Tela de Início.</p>
  </div>`;
}

function telaTrocarPin() {
  return `
  <div class="cartao">
    <h2>Crie seu PIN novo</h2>
    <p>No primeiro acesso, troque o PIN inicial por um só seu.</p>
    <form id="form-pin">
      <div class="campo"><label for="pin-novo">PIN novo (4 a 8 dígitos)</label>
        <input id="pin-novo" type="password" inputmode="numeric" placeholder="Novo PIN"></div>
      <div class="campo"><label for="pin-confirma">Confirme o PIN novo</label>
        <input id="pin-confirma" type="password" inputmode="numeric" placeholder="Repita o PIN"></div>
      <button class="botao primario grande" type="submit">Salvar PIN e entrar</button>
    </form>
  </div>`;
}

// ---------- início ----------
function telaInicio() {
  const vendas = vendasDoDia(db.vendas, hoje());
  const totalDia = vendas.reduce((acc, v) => acc + v.totalCentavos, 0);
  const baixos = estoqueBaixo(db.produtos);
  return `
  <div class="cartao">
    <h2>Olá, ${escapar(usuario.nome)} 👋</h2>
    <p>${escapar(usuario.papel)} · ${hoje().split("-").reverse().join("/")}</p>
    <div class="linha">
      <div class="cartao cresce" style="margin:0"><div class="pequeno">Vendas de hoje</div><div class="total">${formatar(totalDia)}</div><div class="pequeno">${vendas.length} venda(s)</div></div>
      <div class="cartao cresce" style="margin:0"><div class="pequeno">Estoque baixo</div><div class="total" style="color:${baixos.length ? "var(--vermelho)" : "var(--verde)"}">${baixos.length}</div><div class="pequeno">produto(s)</div></div>
    </div>
  </div>
  ${baixos.length ? `<div class="cartao"><h2>⚠️ Estoque baixo</h2><ul class="lista">${baixos.map((p) => `<li><span class="cresce"><span class="nome">${escapar(p.nome)}</span><br><span class="detalhe">restam ${p.estoque} ${p.unidade} · mínimo ${p.minimo}</span></span></li>`).join("")}</ul></div>` : `<div class="cartao"><h2>✅ Estoque em dia</h2><p>Nenhum produto abaixo do mínimo.</p></div>`}
  <div class="cartao">
    <h2>Acesso rápido</h2>
    <div class="linha">
      <button class="botao primario" data-ir="vender">🛒 Nova venda</button>
      <button class="botao" data-ir="estoque">📦 Estoque</button>
      <button class="botao" data-ir="produtos">🏷️ Produtos</button>
      <button class="botao" data-ir="clientes">👥 Clientes</button>
    </div>
  </div>`;
}

// ---------- PDV ----------
function telaPDV() {
  if (!venda) venda = db.vendaPausada ? { ...db.vendaPausada } : novaVenda();
  const t = totaisVenda(venda);
  const c = troco(t.total, venda.pagamentos);
  const cliente = venda.clienteId ? clientePorId(venda.clienteId) : null;
  return `
  <div class="cartao">
    <div class="linha"><h2 class="cresce">Vendas · Nova venda</h2>
      <button class="botao secundario" id="btn-pausar">⏸ Pausar</button>
      <button class="botao perigo" id="btn-cancelar">Cancelar</button></div>
    <input class="busca" id="busca-produto" placeholder="Escanear ou buscar produto…" value="${escapar(busca)}" autocomplete="off">
    <div id="resultados-busca" style="margin-top:8px">${listaResultadosBusca()}</div>
  </div>
  <div class="cartao">
    <h3>Itens da venda</h3>
    ${venda.itens.length === 0 ? `<p class="pequeno">Nenhum item ainda. Busque um produto acima.</p>` : `
    <ul class="lista">${venda.itens.map((item, i) => `
      <li><span class="cresce"><span class="nome">${escapar(item.nome)}</span><br>
      <span class="detalhe">${item.granel ? `${item.quantidade} kg` : `${item.quantidade} × `} ${formatar(item.precoCentavos)}${item.granel ? "/kg" : ""}</span></span>
      <span class="preco">${formatar(subtotalItem(item))}</span>
      <button class="botao secundario" data-remover-item="${i}" aria-label="Remover item">✕</button></li>`).join("")}</ul>`}
    <div class="total-linha"><span>Subtotal</span><strong>${formatar(t.subtotal)}</strong></div>
    ${t.promo ? `<div class="total-linha"><span>Promoção</span><strong>− ${formatar(t.promo)}</strong></div>` : ""}
    <div class="total-linha"><span>Desconto (${venda.descontoPct}%)</span><strong>− ${formatar(t.desconto)}</strong></div>
    ${t.resgate ? `<div class="total-linha"><span>Resgate fidelidade (${t.pontosResgatados} pts)</span><strong>− ${formatar(t.resgate)}</strong></div>` : ""}
    <div class="total-linha"><span class="total">Total</span><span class="total">${formatar(t.total)}</span></div>
    <div class="total-linha"><span>Pago</span><strong>${formatar(c.pago)}</strong></div>
    ${c.falta > 0 ? `<div class="total-linha"><span>Falta</span><strong style="color:var(--vermelho)">${formatar(c.falta)}</strong></div>` : ""}
    ${c.troco > 0 ? `<div class="total-linha"><span>Troco</span><strong style="color:var(--verde)">${formatar(c.troco)}</strong></div>` : ""}
    <div class="campo"><label for="pdv-desconto">Desconto %</label>
      <input id="pdv-desconto" type="number" min="0" max="100" value="${venda.descontoPct}"></div>
    <div class="campo"><label for="pdv-cliente">Cliente (fidelidade / fiado)</label>
      <select id="pdv-cliente"><option value="">Sem cliente</option>
      ${db.clientes.map((cl) => `<option value="${cl.id}" ${venda.clienteId === cl.id ? "selected" : ""}>${escapar(cl.nome)} · ${cl.pontos} pts</option>`).join("")}</select></div>
    ${cliente && cliente.pontos >= 100 ? `<button class="botao" id="btn-resgatar">Resgatar 100 pontos = R$ 5,00 (você tem ${cliente.pontos})</button>` : ""}
  </div>
  <div class="cartao">
    <h3>Pagamento</h3>
    <div class="pagamentos">${METODOS.map(([m, rotulo]) => `<button class="botao" data-metodo="${m}">${rotulo}</button>`).join("")}</div>
    <div id="pagamentos-lista" style="margin-top:8px">${venda.pagamentos.length ? `<ul class="lista">${venda.pagamentos.map((p, i) => `<li><span class="cresce">${METODOS.find(([m]) => m === p.metodo)?.[1] || p.metodo}</span><strong>${formatar(p.valorCentavos)}</strong><button class="botao secundario" data-remover-pagamento="${i}">✕</button></li>`).join("")}</ul>` : `<p class="pequeno">Nenhum pagamento lançado.</p>`}</div>
    <button class="botao primario grande" id="btn-finalizar" ${podeFinalizar(t.total, venda.pagamentos) ? "" : "disabled"}>Finalizar venda · ${formatar(t.total)}</button>
  </div>
  <div class="cartao escondido" id="cupom"></div>`;
}

function listaResultadosBusca() {
  const achados = buscarProdutos(db.produtos, busca).slice(0, 8);
  if (!achados.length) return `<p class="pequeno">Nenhum produto encontrado.</p>`;
  return `<ul class="lista">${achados.map((p) => `
    <li><span class="cresce"><span class="nome">${escapar(p.nome)}</span><br>
    <span class="detalhe">${escapar(p.categoria)} · ${p.granel ? `${formatar(p.preco)}/kg` : formatar(p.preco)} · estoque ${p.estoque} ${p.unidade}</span></span>
    <button class="botao" data-adicionar="${p.id}">Adicionar</button></li>`).join("")}</ul>`;
}

function adicionarItem(produtoId, quantidade = 1) {
  const p = produtoPorId(produtoId);
  if (!p) return;
  if (!venda) venda = novaVenda();
  const existente = venda.itens.find((i) => i.produtoId === p.id);
  if (existente) {
    existente.quantidade = p.granel ? quantidade : existente.quantidade + quantidade;
  } else {
    venda.itens.push({ produtoId: p.id, nome: p.nome, precoCentavos: p.preco, quantidade, granel: p.granel });
  }
  renderizar();
}

// ---------- estoque / produtos / vendas / clientes ----------
function telaEstoque() {
  const baixos = estoqueBaixo(db.produtos);
  return `
  <div class="cartao"><h2>Estoque</h2>
    <input class="busca" id="busca-estoque" placeholder="Buscar produto…" value="${escapar(busca)}">
    <p class="pequeno" style="margin-top:8px">${baixos.length} produto(s) com estoque baixo.</p>
    <ul class="lista">${buscarProdutos(db.produtos, busca).map((p) => `
      <li><span class="cresce"><span class="nome">${escapar(p.nome)}</span><br>
      <span class="detalhe">${escapar(p.categoria)} · mínimo ${p.minimo} ${p.unidade}</span>
      ${p.estoque <= p.minimo ? `<br><span class="alerta">⚠️ Estoque baixo</span>` : ""}</span>
      <span class="preco">${p.estoque} ${p.unidade}</span></li>`).join("")}</ul>
  </div>`;
}

function telaProdutos() {
  return `
  <div class="cartao"><h2>Produtos</h2>
    <input class="busca" id="busca-estoque" placeholder="Buscar produto…" value="${escapar(busca)}">
    <ul class="lista">${buscarProdutos(db.produtos, busca).map((p) => `
      <li><span class="cresce"><span class="nome">${escapar(p.nome)}</span><br>
      <span class="detalhe">${escapar(p.categoria)} · cód. ${p.codigo} · ${p.granel ? "a granel (kg)" : p.unidade}</span></span>
      <span class="preco">${formatar(p.preco)}${p.granel ? "/kg" : ""}</span></li>`).join("")}</ul>
  </div>`;
}

function telaVendas() {
  const lista = [...db.vendas].reverse();
  return `
  <div class="cartao"><h2>Vendas</h2>
    ${lista.length === 0 ? `<p>Nenhuma venda registrada ainda. Faça a primeira no PDV.</p>` : `
    <ul class="lista">${lista.map((v) => `
      <li><span class="cresce"><span class="nome">Venda #${v.numero} · ${v.data.split("-").reverse().join("/")}</span><br>
      <span class="detalhe">${v.itens.map((i) => `${i.quantidade}× ${escapar(i.nome)}`).join(", ")}<br>${v.pagamentos.map((p) => `${METODOS.find(([m]) => m === p.metodo)?.[1] || p.metodo} ${formatar(p.valorCentavos)}`).join(" + ")}</span></span>
      <span class="preco">${formatar(v.totalCentavos)}</span></li>`).join("")}</ul>`}
  </div>`;
}

function telaClientes() {
  return `
  <div class="cartao"><h2>Clientes</h2>
    <ul class="lista">${db.clientes.map((c) => `
      <li><span class="cresce"><span class="nome">${escapar(c.nome)}</span><br>
      <span class="detalhe">${escapar(c.telefone)} · ${escapar(c.endereco)}</span><br>
      <span class="detalhe">Fidelidade: <strong>${c.pontos} pts</strong> · limite fiado ${formatar(c.limiteFiado)}</span></span>
      <a class="botao secundario" href="https://wa.me/55${c.telefone.replace(/\D/g, "")}" target="_blank" rel="noopener">WhatsApp</a></li>`).join("")}</ul>
  </div>`;
}

// ---------- mais ----------
function telaMais() {
  return `
  <div class="cartao"><h2>Mais</h2>
    <div class="lista">
      <button class="botao secundario" data-ir="financeiro" style="width:100%;text-align:left">💰 Financeiro (DRE e fluxo de caixa)</button>
      <button class="botao secundario" data-ir="fidelidade" style="width:100%;text-align:left">⭐ Fidelidade e promoções</button>
      <button class="botao secundario" data-ir="sincronizacao" style="width:100%;text-align:left">🔄 Sincronização com a loja</button>
      <button class="botao secundario" data-ir="configuracoes" style="width:100%;text-align:left">⚙️ Configurações</button>
    </div>
  </div>
  <div class="cartao"><h2>Sobre</h2>
    <p>Zion System · Garcia Rações · versão mobile de demonstração.</p>
    <p class="pequeno">Os dados ficam só neste aparelho. A NFC-e é de demonstração, sem valor fiscal.</p>
  </div>`;
}

function telaFinanceiro() {
  const vendas = db.vendas;
  const receita = vendas.reduce((a, v) => a + v.totalCentavos, 0);
  const custo = vendas.reduce((a, v) => a + v.itens.reduce((s, i) => s + (produtoPorId(i.produtoId)?.custo || 0) * (i.granel ? i.quantidade : Math.round(i.quantidade)), 0), 0);
  const entradas = db.entradasFinanceiras.reduce((a, e) => a + e.valorCentavos * (e.tipo === "receita" ? 1 : -1), 0);
  return `
  <div class="cartao"><h2>Financeiro</h2>
    <div class="total-linha"><span>Receita (vendas)</span><strong>${formatar(receita)}</strong></div>
    <div class="total-linha"><span>Custo das vendas</span><strong>− ${formatar(Math.round(custo))}</strong></div>
    <div class="total-linha"><span>Outras entradas/saídas</span><strong>${formatar(entradas)}</strong></div>
    <div class="total-linha"><span class="total">Resultado</span><span class="total">${formatar(receita - Math.round(custo) + entradas)}</span></div>
  </div>
  <div class="cartao"><h2>Lançar entrada/saída</h2>
    <form id="form-financeiro">
      <div class="campo"><label for="fin-tipo">Tipo</label><select id="fin-tipo"><option value="receita">Receita</option><option value="despesa">Despesa</option></select></div>
      <div class="campo"><label for="fin-descricao">Descrição</label><input id="fin-descricao" placeholder="ex.: Conta de luz"></div>
      <div class="campo"><label for="fin-valor">Valor (R$)</label><input id="fin-valor" inputmode="decimal" placeholder="0,00"></div>
      <button class="botao primario" type="submit">Lançar</button>
    </form>
  </div>
  <div class="cartao"><h2>Fluxo de caixa</h2>
    ${db.entradasFinanceiras.length === 0 && vendas.length === 0 ? `<p>Nenhum lançamento ainda.</p>` : `
    <ul class="lista">${[...db.entradasFinanceiras].reverse().map((e) => `<li><span class="cresce">${escapar(e.descricao)}<br><span class="detalhe">${e.data}</span></span><strong style="color:${e.tipo === "receita" ? "var(--verde)" : "var(--vermelho)"}">${e.tipo === "receita" ? "+" : "−"} ${formatar(e.valorCentavos)}</strong></li>`).join("")}</ul>`}
  </div>`;
}

function telaFidelidade() {
  return `
  <div class="cartao"><h2>Fidelidade</h2>
    <p>1 ponto a cada R$ 10,00 em compras. 100 pontos = R$ 5,00 de desconto.</p>
    <ul class="lista">${db.clientes.map((c) => `<li><span class="cresce"><span class="nome">${escapar(c.nome)}</span></span><strong>${c.pontos} pts</strong></li>`).join("")}</ul>
  </div>
  <div class="cartao"><h2>Promoções ativas</h2>
    <ul class="lista">${db.promocoes.filter((p) => p.ativa).map((p) => `<li><span class="cresce"><span class="nome">${escapar(p.nome)}</span><br><span class="detalhe">${p.desconto}% off · ${escapar(p.alvo)}</span></span></li>`).join("") || `<li>Nenhuma promoção ativa.</li>`}</ul>
  </div>`;
}

function telaSincronizacao() {
  const s = db.sincronizacao;
  return `
  <div class="cartao"><h2>Sincronização com a loja</h2>
    <p>O PDV continua offline: as mudanças ficam neste aparelho e são enviadas quando houver internet. Vendas nunca são sobrescritas.</p>
    <p>Status: <strong>${escapar(s.status)}</strong><br>Última sincronização: <strong>${s.ultima || "nunca"}</strong></p>
    <form id="form-sync">
      <div class="campo"><label for="sync-url">URL do Supabase</label><input id="sync-url" placeholder="https://seu-projeto.supabase.co" value="${escapar(s.supabaseUrl)}"></div>
      <div class="campo"><label for="sync-key">Chave anônima (anon key)</label><input id="sync-key" placeholder="Cole a anon key — nunca a service_role" value="${escapar(s.supabaseKey)}" autocomplete="off"></div>
      <div class="campo"><label for="sync-worker">URL do Worker Cloudflare (opcional)</label><input id="sync-worker" placeholder="https://zion-sync.seu-dominio.workers.dev" value="${escapar(s.workerUrl)}"></div>
      <div class="linha"><button class="botao primario" type="submit">Salvar</button>
      <button class="botao" type="button" id="btn-testar-sync">Testar conexão</button></div>
    </form>
    <p class="pequeno" style="margin-top:10px">Sem configuração, o app funciona 100% local e offline. O passo a passo para criar o projeto gratuito (Supabase + Cloudflare) está no README do repositório.</p>
    <div id="sync-resultado"></div>
  </div>`;
}

function telaConfiguracoes() {
  return `
  <div class="cartao"><h2>Configurações</h2>
    <p class="pequeno">Empresa: Garcia Rações · Itaguaí/RJ</p>
    <div class="linha">
      <button class="botao" id="btn-backup">Baixar backup (JSON)</button>
      <button class="botao perigo" id="btn-reset">Restaurar dados de demonstração</button>
    </div>
    <p class="pequeno" style="margin-top:10px">O backup salva produtos, clientes, vendas e pontos neste aparelho.</p>
  </div>`;
}

// ---------- renderização ----------
function renderizar() {
  const app = $("#app");
  const nav = $("#nav");
  if (!usuario) {
    tela = tela === "trocar-pin" ? "trocar-pin" : "login";
    nav.classList.add("escondido");
    app.innerHTML = tela === "trocar-pin" ? telaTrocarPin() : telaLogin();
    ligarLogin();
    return;
  }
  nav.classList.remove("escondido");
  const topoUsuario = $("#usuario-topo");
  if (topoUsuario) topoUsuario.textContent = `${usuario.nome} · ${usuario.papel}`;
  const sair = $("#btn-sair");
  if (sair) sair.classList.remove("escondido");
  const telas = {
    inicio: telaInicio, vender: telaPDV, estoque: telaEstoque, produtos: telaProdutos,
    vendas: telaVendas, clientes: telaClientes, mais: telaMais,
    financeiro: telaFinanceiro, fidelidade: telaFidelidade,
    sincronizacao: telaSincronizacao, configuracoes: telaConfiguracoes,
  };
  app.innerHTML = (telas[tela] || telaInicio)();
  document.querySelectorAll("#nav button").forEach((b) => b.classList.toggle("ativo", b.dataset.ir === tela || (tela === "vender" && b.dataset.ir === "vender")));
  ligarEventos();
}

function ligarLogin() {
  const form = $("#form-login");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const u = autenticar(db.usuarios, $("#login-usuario").value, $("#login-pin").value);
      if (!u) { renderizarComMensagem("Usuário ou PIN incorretos."); return; }
      usuario = u;
      if (u.precisaTrocarPin) { tela = "trocar-pin"; renderizar(); return; }
      venda = null; ir("inicio");
    });
  }
  const formPin = $("#form-pin");
  if (formPin) {
    formPin.addEventListener("submit", (e) => {
      e.preventDefault();
      const novo = $("#pin-novo").value.trim();
      const conf = $("#pin-confirma").value.trim();
      if (!/^\d{4,8}$/.test(novo)) { alert("O PIN precisa ter de 4 a 8 dígitos."); return; }
      if (novo !== conf) { alert("Os PINs não conferem."); return; }
      usuario.pin = novo;
      usuario.precisaTrocarPin = false;
      persistir();
      venda = null; ir("inicio");
    });
  }
  const btn = $("#btn-instalar");
  if (btn) btn.addEventListener("click", instalar);
}

function renderizarComMensagem(msg) {
  const app = $("#app");
  app.innerHTML = telaLogin(msg);
  ligarLogin();
}

function ligarEventos() {
  document.querySelectorAll("[data-ir]").forEach((b) => b.addEventListener("click", () => { busca = ""; ir(b.dataset.ir); }));
  const buscaEl = $("#busca-produto") || $("#busca-estoque");
  if (buscaEl) buscaEl.addEventListener("input", (e) => { busca = e.target.value; atualizarBusca(); });
  document.querySelectorAll("[data-adicionar]").forEach((b) => b.addEventListener("click", () => {
    const p = produtoPorId(Number(b.dataset.adicionar));
    if (p?.granel) { abrirPeso(p); return; }
    adicionarItem(p.id, 1);
  }));
  document.querySelectorAll("[data-remover-item]").forEach((b) => b.addEventListener("click", () => { venda.itens.splice(Number(b.dataset.removerItem), 1); renderizar(); }));
  document.querySelectorAll("[data-remover-pagamento]").forEach((b) => b.addEventListener("click", () => { venda.pagamentos.splice(Number(b.dataset.removerPagamento), 1); renderizar(); }));
  const descontoEl = $("#pdv-desconto");
  if (descontoEl) descontoEl.addEventListener("change", () => { venda.descontoPct = Math.min(100, Math.max(0, Number(descontoEl.value) || 0)); renderizar(); });
  const clienteEl = $("#pdv-cliente");
  if (clienteEl) clienteEl.addEventListener("change", () => { venda.clienteId = clienteEl.value ? Number(clienteEl.value) : null; venda.resgatePontos = 0; renderizar(); });
  const resgatar = $("#btn-resgatar");
  if (resgatar) resgatar.addEventListener("click", () => { venda.resgatePontos = 100; renderizar(); });
  document.querySelectorAll("[data-metodo]").forEach((b) => b.addEventListener("click", () => pedirPagamento(b.dataset.metodo)));
  const pausar = $("#btn-pausar");
  if (pausar) pausar.addEventListener("click", () => {
    db.vendaPausada = venda.itens.length || venda.pagamentos.length ? venda : null;
    persistir(); venda = null; alert(db.vendaPausada ? "Venda pausada. Você pode retomar no PDV." : "Nada para pausar."); ir("inicio");
  });
  const cancelar = $("#btn-cancelar");
  if (cancelar) cancelar.addEventListener("click", () => { if (confirm("Cancelar esta venda?")) { venda = novaVenda(); renderizar(); } });
  const finalizar = $("#btn-finalizar");
  if (finalizar) finalizar.addEventListener("click", finalizarVenda);
  const formFin = $("#form-financeiro");
  if (formFin) formFin.addEventListener("submit", (e) => {
    e.preventDefault();
    const valor = lerValor($("#fin-valor").value);
    if (valor <= 0 || !$("#fin-descricao").value.trim()) { alert("Informe a descrição e um valor maior que zero."); return; }
    db.entradasFinanceiras.push({ tipo: $("#fin-tipo").value, descricao: $("#fin-descricao").value.trim(), valorCentavos: valor, data: hoje() });
    persistir(); renderizar();
  });
  const formSync = $("#form-sync");
  if (formSync) formSync.addEventListener("submit", (e) => {
    e.preventDefault();
    db.sincronizacao.supabaseUrl = $("#sync-url").value.trim();
    db.sincronizacao.supabaseKey = $("#sync-key").value.trim();
    db.sincronizacao.workerUrl = $("#sync-worker").value.trim();
    persistir(); alert("Configuração de sincronização salva.");
  });
  const testar = $("#btn-testar-sync");
  if (testar) testar.addEventListener("click", testarConexao);
  const backup = $("#btn-backup");
  if (backup) backup.addEventListener("click", baixarBackup);
  const reset = $("#btn-reset");
  if (reset) reset.addEventListener("click", () => {
    if (!confirm("Restaurar os dados de demonstração? Suas vendas e alterações serão apagadas.")) return;
    localStorage.removeItem("zion-system:v1");
    location.reload();
  });
}

function atualizarBusca() {
  const alvo = $("#resultados-busca");
  if (alvo) alvo.innerHTML = listaResultadosBusca();
  if (tela === "estoque" || tela === "produtos") renderizar();
  const input = $("#busca-produto") || $("#busca-estoque");
  if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
}

function abrirPeso(produto) {
  const peso = prompt(`Quantos kg de ${produto.nome}? (ex.: 2,5)`, "1");
  if (peso === null) return;
  const kg = Number(String(peso).replace(",", "."));
  if (!Number.isFinite(kg) || kg <= 0) { alert("Informe um peso maior que zero."); return; }
  adicionarItem(produto.id, kg);
}

function pedirPagamento(metodo) {
  const t = totaisVenda(venda);
  const c = troco(t.total, venda.pagamentos);
  if (c.falta <= 0) { alert("O total já está pago."); return; }
  if (metodo === "fiado" && !venda.clienteId) { alert("Fiado precisa de um cliente selecionado."); return; }
  const valorTexto = prompt(`Valor em ${METODOS.find(([m]) => m === metodo)[1]} (falta ${formatar(c.falta)}):`, (c.falta / 100).toFixed(2).replace(".", ","));
  if (valorTexto === null) return;
  const valor = lerValor(valorTexto);
  if (valor <= 0) { alert("Informe um valor maior que zero."); return; }
  if (metodo === "fiado" && venda.clienteId) {
    const cliente = clientePorId(venda.clienteId);
    const fiadoAberto = db.vendas.filter((v) => v.clienteId === cliente.id && v.pagamentos.some((p) => p.metodo === "fiado")).reduce((a, v) => a + v.totalCentavos, 0);
    if (fiadoAberto + valor > cliente.limiteFiado) { alert(`Fiado acima do limite de ${formatar(cliente.limiteFiado)} para ${cliente.nome}.`); return; }
  }
  venda.pagamentos.push({ metodo, valorCentavos: valor });
  renderizar();
}

function finalizarVenda() {
  const t = totaisVenda(venda);
  if (!podeFinalizar(t.total, venda.pagamentos)) return;
  for (const item of venda.itens) {
    const p = produtoPorId(item.produtoId);
    if (!p) continue;
    const { novo, falta } = baixarEstoque(p.estoque, item.quantidade);
    if (falta > 0) { alert(`Estoque insuficiente de ${p.nome}.`); return; }
    p.estoque = novo;
  }
  const numero = db.vendas.length + 1;
  const pontos = pontosGanhos(t.total);
  const cliente = venda.clienteId ? clientePorId(venda.clienteId) : null;
  if (cliente) {
    cliente.pontos = Math.max(0, cliente.pontos - t.pontosResgatados + pontos);
  }
  const c = troco(t.total, venda.pagamentos);
  db.vendas.push({
    numero, data: hoje(), clienteId: venda.clienteId, totalCentavos: t.total,
    descontoCentavos: t.desconto + t.resgate, itens: venda.itens, pagamentos: venda.pagamentos,
  });
  db.vendaPausada = null;
  persistir();
  const cupom = $("#cupom");
  const vendaFeita = venda;
  venda = novaVenda();
  renderizar();
  const el = $("#cupom");
  if (el) {
    el.classList.remove("escondido");
    el.innerHTML = `<h2>✅ Venda #${numero} finalizada!</h2>
      <p>Total: <strong>${formatar(t.total)}</strong>${c.troco > 0 ? `<br>Troco: <strong>${formatar(c.troco)}</strong>` : ""}${cliente ? `<br>${escapar(cliente.nome)} ganhou ${pontos} ponto(s) de fidelidade.` : ""}</p>
      <p class="pequeno">Cupom de demonstração — NFC-e sem valor fiscal.</p>
      <button class="botao primario" data-ir="vender">Nova venda</button>`;
    el.querySelector("[data-ir]").addEventListener("click", () => ir("vender"));
  }
  void vendaFeita;
}

async function testarConexao() {
  const out = $("#sync-resultado");
  const base = db.sincronizacao.workerUrl || db.sincronizacao.supabaseUrl;
  if (!base) { if (out) out.innerHTML = `<p class="pequeno">Configure a URL do Supabase ou do Worker primeiro.</p>`; return; }
  if (out) out.innerHTML = `<p class="pequeno">Testando…</p>`;
  try {
    const url = db.sincronizacao.workerUrl || `${base.replace(/\/$/, "")}/rest/v1/products?select=id&limit=1`;
    const res = await fetch(url, { method: "GET", headers: db.sincronizacao.workerUrl ? {} : { apikey: db.sincronizacao.supabaseKey }, signal: AbortSignal.timeout(10000) });
    db.sincronizacao.status = res.ok ? "sincronizado" : "erro";
    db.sincronizacao.ultima = new Date().toISOString();
    persistir();
    if (out) out.innerHTML = res.ok
      ? `<div class="mensagem info">Conexão OK (${res.status}). Sincronização configurada.</div>`
      : `<div class="mensagem erro">O servidor respondeu ${res.status}. Confira a URL e a chave.</div>`;
  } catch (e) {
    db.sincronizacao.status = "offline";
    persistir();
    if (out) out.innerHTML = `<div class="mensagem erro">Não foi possível conectar. Confira a URL e a internet do aparelho.</div>`;
  }
}

function baixarBackup() {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `zion-system-backup-${hoje()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------- instalação ----------
async function instalar() {
  if (eventoInstalar) {
    eventoInstalar.prompt();
    await eventoInstalar.userChoice;
    eventoInstalar = null;
    return;
  }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  alert(ios
    ? "No iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”."
    : "No Android: toque no menu ⋮ do Chrome e depois em “Instalar app” ou “Adicionar à tela inicial”.");
}

window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); eventoInstalar = e; });

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}

document.addEventListener("DOMContentLoaded", renderizar);
