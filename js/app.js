(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = OS.esc, app = $("#app");
  var S = { tab: "lista", ver: null, fil: "abertas", busca: "", toastT: null };
  var FIL = [["abertas", "Abertas"], ["pronto", "Prontas"], ["aguardando", "Orçamento"], ["entregue", "Entregues"], ["todas", "Todas"]];

  function toast(m) { var t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(S.toastT); S.toastT = setTimeout(function () { t.hidden = true; }, 3500); }
  function chip(k) { var s = OS.st(k); return '<span class="chip" style="--c:' + s.c + '">' + esc(s.n) + '</span>'; }
  function apTxt(o) { return esc([o.ap.marca, o.ap.modelo].filter(Boolean).join(" ") || o.ap.tipo); }
  function marca(tab) { $$("#abas button").forEach(function (b) { if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }); }
  function ir(tab) { S.tab = tab; S.ver = null; marca(tab); pinta(); window.scrollTo(0, 0); }
  function pinta() { $("#negocio").textContent = OS.D().cfg.nome || ""; if (S.ver) return telaOS(OS.get(S.ver)); ({ lista: telaLista, nova: telaNova, ajustes: telaAjustes })[S.tab](); }

  /* ---------- Lista ---------- */
  function telaLista() {
    var r = OS.resumo();
    app.innerHTML = '<section class="cards"><div class="num"><b>' + r.abertas + '</b><span>em aberto</span></div><div class="num ok"><b>' + r.prontas + '</b><span>prontas para retirar</span></div><div class="num"><b>' + OS.brl(r.mes) + '</b><span>entregue neste mês</span></div></section>' +
      '<label class="busca">Buscar<input id="busca" type="search" placeholder="Cliente, aparelho, telefone ou nº da OS" value="' + esc(S.busca) + '"></label>' +
      '<div class="chips" id="fils" role="group" aria-label="Filtrar por situação">' + FIL.map(function (f) { return '<button type="button" class="f" data-fil="' + f[0] + '"' + (S.fil === f[0] ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + f[1] + '</button>'; }).join("") + '</div><div id="lista"></div>';
    pintaLista();
  }
  function pintaLista() {
    var L = OS.lista(S.fil, S.busca), el = $("#lista"); if (!el) return;
    if (!L.length) { el.innerHTML = (S.busca || OS.D().os.length) ? '<div class="vazio"><b>Nenhuma ordem aqui</b><p>Mude o filtro ou a busca.</p></div>' : '<div class="vazio"><b>Nenhuma ordem ainda</b><p>Toque em “Nova OS” quando o primeiro aparelho chegar.</p><button type="button" class="btn" data-demo>Ver com exemplos</button></div>'; return; }
    el.innerHTML = L.map(function (o) { return '<button type="button" class="item" data-ver="' + o.id + '"><span class="nn">' + OS.fmtNum(o.n) + '</span><span class="tx"><b>' + esc(o.cli.n) + '</b><small>' + apTxt(o) + ' · ' + esc(o.defeito) + '</small></span><span class="dir">' + chip(o.st) + '<small>' + (OS.total(o) ? OS.brl(OS.total(o)) : "sem orçamento") + '</small></span></button>'; }).join("");
  }

  /* ---------- Detalhe ---------- */
  function proximo(k) { return { recebido: "aguardando", aguardando: "reparo", reparo: "pronto", pronto: "entregue" }[k]; }
  function telaOS(o) {
    if (!o) { S.ver = null; return pinta(); }
    var cfg = OS.D().cfg, wa = OS.linkWa(o), prox = proximo(o.st), g = OS.garantiaAte(o), aberta = ["entregue", "cancelado"].indexOf(o.st) < 0;
    app.innerHTML = '<div class="barra noprint"><button type="button" class="btn" data-voltar>← Voltar</button></div>' +
      '<section class="bloco cab"><div><small>' + OS.fmtNum(o.n) + ' · ' + esc(OS.dataHora(o.ts)) + '</small><h1>' + esc(o.cli.n) + '</h1><p>' + apTxt(o) + ' (' + esc(o.ap.tipo) + ')</p></div>' + chip(o.st) + '</section>' +
      '<div class="linha noprint">' + OS.ST.map(function (s) { return '<span class="pt' + (o.hist.some(function (h) { return h.s === s.k; }) ? ' on' : '') + '" style="--c:' + s.c + '" title="' + esc(s.n) + '"></span>'; }).join("") + '</div>' +
      '<section class="bloco"><h2>Defeito relatado</h2><p>' + esc(o.defeito) + '</p>' + (o.acess ? '<h2 class="h2b">Acessórios deixados</h2><p>' + esc(o.acess) + '</p>' : '') + (o.obs ? '<h2 class="h2b">Observações</h2><p>' + esc(o.obs) + '</p>' : '') + (o.cli.tel ? '<h2 class="h2b">Telefone</h2><p>' + esc(OS.maskFone(o.cli.tel)) + '</p>' : '') + '</section>' +
      '<section class="bloco"><h2>Serviços e peças</h2>' + (o.itens.length ? '<ul class="its">' + o.itens.map(function (i, x) { return '<li><span>' + esc(i.d) + '</span><b>' + OS.brl(i.v) + '</b><button type="button" class="x noprint" data-rmi="' + x + '" aria-label="Remover ' + esc(i.d) + '">×</button></li>'; }).join("") + '</ul>' : '<p class="dica">Nenhum item ainda.</p>') +
      '<form id="fItem" class="add noprint" autocomplete="off"><input id="i-d" placeholder="Serviço/peça" maxlength="60" aria-label="Serviço ou peça"><input id="i-v" inputmode="decimal" placeholder="Valor" aria-label="Valor"><button class="btn primary" type="submit">Incluir</button></form>' +
      '<dl class="tot"><div><dt>Total</dt><dd>' + OS.brl(OS.total(o)) + '</dd></div><div><dt>Sinal pago</dt><dd>' + OS.brl(o.sinal) + '</dd></div><div class="forte"><dt>A pagar</dt><dd>' + OS.brl(OS.saldo(o)) + '</dd></div></dl>' +
      '<form id="fSinal" class="add noprint" autocomplete="off"><input id="s-v" inputmode="decimal" placeholder="Sinal recebido (R$)" aria-label="Sinal recebido" value="' + (o.sinal ? o.sinal.toFixed(2).replace(".", ",") : "") + '"><button class="btn" type="submit">Salvar sinal</button></form></section>' +
      (g ? '<p class="gar">Garantia de ' + cfg.garantia + ' dias, até ' + esc(OS.dataHora(g).split(" às")[0]) + '.</p>' : '') +
      '<section class="bloco noprint"><h2>Histórico</h2><ul class="hist">' + o.hist.slice().reverse().map(function (h) { return '<li>' + chip(h.s) + '<small>' + esc(OS.dataHora(h.ts)) + '</small></li>'; }).join("") + '</ul></section>' +
      '<div class="acoes noprint">' + (prox ? '<button type="button" class="btn primary" data-avanca="' + prox + '">Marcar como: ' + esc(OS.st(prox).n) + '</button>' : '') +
      (wa ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(wa) + '">Avisar cliente no WhatsApp</a>' : '') +
      '<button type="button" class="btn" data-print>Imprimir comprovante</button>' +
      (aberta ? '<button type="button" class="btn perigo" data-cancela>Cancelar OS</button>' : '') +
      '<button type="button" class="btn perigo" data-excluir="' + o.id + '">Excluir OS</button></div>' +
      '<footer class="prn"><p>' + esc(cfg.nome || "Assistência técnica") + (cfg.tel ? ' · ' + esc(OS.maskFone(cfg.tel)) : '') + '</p><p>Retirada do aparelho mediante apresentação deste comprovante.</p><div class="assl"><span>Assinatura do cliente</span></div></footer>';
  }

  /* ---------- Nova OS ---------- */
  function telaNova() {
    app.innerHTML = '<form id="fNova" novalidate autocomplete="off"><section class="bloco"><h2>Cliente</h2>' +
      '<label>Nome<input id="n-n" maxlength="80"></label><label>WhatsApp<input id="n-t" inputmode="tel" placeholder="(12) 99999-9999"></label></section>' +
      '<section class="bloco"><h2>Aparelho</h2><label>Tipo<select id="n-tp"><option>Celular</option><option>Notebook</option><option>Computador</option><option>Tablet</option><option>Videogame</option><option>Outro</option></select></label>' +
      '<div class="dupla"><label>Marca<input id="n-m" maxlength="30"></label><label>Modelo<input id="n-o" maxlength="40"></label></div>' +
      '<label>Defeito relatado<textarea id="n-d" rows="3" maxlength="300" placeholder="O que o cliente disse que está acontecendo"></textarea></label>' +
      '<label>Acessórios deixados<input id="n-a" maxlength="80" placeholder="Carregador, capinha, chip…"></label>' +
      '<label>Observações do estado<input id="n-b" maxlength="120" placeholder="Riscos, trincas, marcas de queda…"></label></section>' +
      '<p class="erro" id="erro" role="alert"></p><button class="btn primary block" type="submit">Abrir ordem de serviço</button></form>';
  }
  function salvarNova() {
    var v = function (s) { return $(s).value.trim(); }, erro = $("#erro");
    function falha(m, s) { erro.textContent = m; $(s).focus(); }
    if (v("#n-n").length < 2) return falha("Digite o nome do cliente.", "#n-n");
    if (!v("#n-m") && !v("#n-o")) return falha("Informe a marca ou o modelo do aparelho.", "#n-m");
    if (v("#n-d").length < 3) return falha("Descreva o defeito relatado.", "#n-d");
    var o = OS.add({ cli: { n: v("#n-n"), tel: OS.dig($("#n-t").value) }, ap: { tipo: $("#n-tp").value, marca: v("#n-m"), modelo: v("#n-o") }, defeito: v("#n-d"), acess: v("#n-a"), obs: v("#n-b") });
    if (!o) return falha("Não foi possível salvar: o espaço do navegador acabou. Baixe uma cópia em Ajustes.", "#n-n");
    S.tab = "lista"; S.ver = o.id; marca("lista"); pinta(); window.scrollTo(0, 0); toast("OS " + OS.fmtNum(o.n) + " aberta.");
  }

  /* ---------- Ajustes ---------- */
  function telaAjustes() {
    var c = OS.D().cfg;
    app.innerHTML = '<section class="bloco"><h2>Sua assistência</h2><form id="fCfg" autocomplete="off"><label>Nome<input id="c-n" value="' + esc(c.nome) + '" placeholder="Ex.: Tec Cell Centro"></label><label>WhatsApp<input id="c-t" inputmode="tel" value="' + esc(OS.maskFone(c.tel)) + '" placeholder="(12) 99999-9999"></label><label>Garantia do serviço (dias)<input id="c-g" inputmode="numeric" value="' + esc(c.garantia) + '"></label><button class="btn primary block" type="submit">Salvar</button></form></section>' +
      '<section class="bloco"><h2>Dados</h2><div class="grupo"><button type="button" class="btn" data-demo>Carregar exemplos</button><button type="button" class="btn" data-exp>Baixar cópia</button><label class="btn" tabindex="0">Restaurar cópia<input type="file" id="imp" accept="application/json" hidden></label></div><p class="dica">Os dados ficam só neste aparelho. Baixe uma cópia de vez em quando. Não anote senha de desbloqueio do cliente no sistema.</p></section>';
  }

  /* ---------- Eventos ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button, a"); if (!b) return; var d = b.dataset;
    if (d.tab) return ir(d.tab);
    if (d.ver) { S.ver = d.ver; pinta(); return window.scrollTo(0, 0); }
    if (d.voltar !== undefined) { S.ver = null; return pinta(); }
    if (d.fil) { S.fil = d.fil; $$("#fils .f").forEach(function (x) { x.setAttribute("aria-pressed", x.dataset.fil === S.fil ? "true" : "false"); }); return pintaLista(); }
    if (d.avanca) { var o = OS.setSt(S.ver, d.avanca); pinta(); return toast("Situação: " + OS.st(o.st).n + "."); }
    if (d.cancela !== undefined) { if (confirm("Cancelar esta ordem de serviço?")) { OS.setSt(S.ver, "cancelado"); pinta(); toast("OS cancelada."); } return; }
    if (d.excluir) { if (confirm("Excluir esta OS? Não dá para desfazer.")) { OS.del(d.excluir); S.ver = null; pinta(); toast("OS excluída."); } return; }
    if (d.rmi !== undefined) { OS.rmItem(S.ver, +d.rmi); return pinta(); }
    if (d.print !== undefined) return window.print();
    if (d.demo !== undefined) { OS.demo(); toast("Exemplos carregados."); return pinta(); }
    if (d.exp !== undefined) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([OS.exportar()], { type: "application/json" })); a.download = "os-facil-copia.json"; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  });
  document.addEventListener("submit", function (e) {
    e.preventDefault(); var id = e.target.id;
    if (id === "fNova") salvarNova();
    else if (id === "fItem") { if (OS.addItem(S.ver, $("#i-d").value, $("#i-v").value)) pinta(); else { toast("Informe o serviço e um valor maior que zero."); $("#i-d").focus(); } }
    else if (id === "fSinal") { OS.setSinal(S.ver, $("#s-v").value); pinta(); toast("Sinal salvo."); }
    else if (id === "fCfg") { var c = OS.D().cfg; c.nome = $("#c-n").value.trim(); c.tel = OS.dig($("#c-t").value); c.garantia = Math.max(0, Math.min(999, parseInt($("#c-g").value, 10) || 0)); OS.salvar(); pinta(); toast("Salvo."); }
  });
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t.id === "busca") { S.busca = t.value; pintaLista(); }
    else if (t.id === "n-t" || t.id === "c-t") t.value = OS.maskFone(t.value);
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "imp" && t.files[0]) { var r = new FileReader(); r.onload = function () { try { OS.importar(r.result); toast("Cópia restaurada."); pinta(); } catch (err) { toast("Arquivo inválido."); } }; r.readAsText(t.files[0]); }
  });
  ir("lista");
})();
