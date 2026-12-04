/* OS Fácil | dados e regras (salvos no navegador). */
var OS = (function () {
  var K = "os-facil-v1", D;
  var ST = [
    { k: "recebido", n: "Recebido", c: "#7A8794" }, { k: "aguardando", n: "Orçamento", c: "#C9850A" },
    { k: "reparo", n: "Em reparo", c: "#2F6FDE" }, { k: "pronto", n: "Pronto", c: "#1E8E5A" },
    { k: "entregue", n: "Entregue", c: "#4B5563" }, { k: "cancelado", n: "Cancelado", c: "#B3261E" }
  ];
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function novo() { return { cfg: { nome: "", tel: "", garantia: 90 }, prox: 1, os: [] }; }
  function carregar() { try { var x = JSON.parse(localStorage.getItem(K)); if (x && x.cfg && Array.isArray(x.os)) { x.prox = x.prox || x.os.length + 1; return x; } } catch (e) {} return novo(); }
  function salvar() { try { localStorage.setItem(K, JSON.stringify(D)); return true; } catch (e) { return false; } }
  D = carregar();

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function dataHora(ts) { var d = new Date(ts); return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear() + " às " + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function dataCurta(ts) { var d = new Date(ts); return pad(d.getDate()) + "/" + pad(d.getMonth() + 1); }
  function dig(t) { return String(t || "").replace(/\D/g, ""); }
  function maskFone(v) { var d = dig(v).slice(0, 11), o = ""; if (d.length > 0) o = "(" + d.slice(0, 2); if (d.length >= 3) o += ") " + d.slice(2, d.length > 10 ? 7 : 6); var c = d.length > 10 ? 7 : 6; if (d.length > c) o += "-" + d.slice(c); return o; }
  function num(v) { var n = parseFloat(String(v == null ? "" : v).replace(/\./g, "").replace(",", ".")); return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; }
  function brl(v) { return "R$ " + (Math.round((v || 0) * 100) / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function st(k) { return ST.find(function (s) { return s.k === k; }) || ST[0]; }
  function get(id) { return D.os.find(function (o) { return o.id === id; }); }
  function total(o) { return o.itens.reduce(function (s, i) { return s + i.v; }, 0); }
  function saldo(o) { return Math.max(0, total(o) - (o.sinal || 0)); }
  function fmtNum(n) { return "#" + String(n).padStart(4, "0"); }

  function add(d) {
    var o = { id: uid(), n: D.prox, cli: d.cli, ap: d.ap, defeito: d.defeito, acess: d.acess || "", obs: d.obs || "", itens: [], sinal: 0, st: "recebido", hist: [{ s: "recebido", ts: Date.now() }], ts: Date.now() };
    D.prox++; D.os.push(o); if (salvar()) return o; D.os.pop(); D.prox--; return null;
  }
  function setSt(id, k) { var o = get(id); if (!o || o.st === k) return o; o.st = k; o.hist.push({ s: k, ts: Date.now() }); salvar(); return o; }
  function addItem(id, d, v) { var o = get(id); if (!o || !String(d).trim() || !num(v)) return false; o.itens.push({ d: String(d).trim(), v: num(v) }); salvar(); return true; }
  function rmItem(id, i) { var o = get(id); if (o) { o.itens.splice(i, 1); salvar(); } }
  function setSinal(id, v) { var o = get(id); if (o) { o.sinal = num(v); salvar(); } }
  function del(id) { D.os = D.os.filter(function (o) { return o.id !== id; }); salvar(); }
  function lista(fil, busca) {
    var b = String(busca || "").trim().toLowerCase(), bd = dig(b);
    return D.os.slice().sort(function (a, c) { return c.ts - a.ts; }).filter(function (o) {
      if (fil === "abertas" ? ["entregue", "cancelado"].indexOf(o.st) >= 0 : fil && fil !== "todas" && o.st !== fil) return false;
      if (!b) return true;
      return o.cli.n.toLowerCase().indexOf(b) >= 0 || (o.ap.modelo + " " + o.ap.marca).toLowerCase().indexOf(b) >= 0 || fmtNum(o.n).indexOf(b) >= 0 || (bd && dig(o.cli.tel).indexOf(bd) >= 0);
    });
  }
  function resumo() {
    var m = new Date(), ini = new Date(m.getFullYear(), m.getMonth(), 1).getTime(), r = { abertas: 0, prontas: 0, mes: 0 };
    D.os.forEach(function (o) {
      if (["entregue", "cancelado"].indexOf(o.st) < 0) r.abertas++;
      if (o.st === "pronto") r.prontas++;
      if (o.st === "entregue") { var h = o.hist.filter(function (x) { return x.s === "entregue"; })[0]; if (h && h.ts >= ini) r.mes += total(o); }
    });
    return r;
  }
  function garantiaAte(o) { var h = o.hist.filter(function (x) { return x.s === "entregue"; })[0]; if (!h || !D.cfg.garantia) return null; return h.ts + D.cfg.garantia * 86400000; }
  function linkWa(o) {
    var n = dig(o.cli.tel); if (!n) return ""; if (n.length <= 11) n = "55" + n;
    var nome = o.cli.n.split(" ")[0], neg = D.cfg.nome || "a assistência", ap = (o.ap.marca + " " + o.ap.modelo).trim() || "aparelho", t = "";
    var ref = "Olá, " + nome + "! Aqui é da " + neg + ". ";
    if (o.st === "recebido") t = ref + "Recebemos seu " + ap + " (OS " + fmtNum(o.n) + "). Assim que tivermos o diagnóstico, avisamos.";
    else if (o.st === "aguardando") t = ref + "Terminamos a análise do seu " + ap + " (OS " + fmtNum(o.n) + "). O orçamento ficou em " + brl(total(o)) + ". Posso seguir com o reparo?";
    else if (o.st === "reparo") t = ref + "Seu " + ap + " (OS " + fmtNum(o.n) + ") já está em reparo. Avisamos quando ficar pronto.";
    else if (o.st === "pronto") t = ref + "Seu " + ap + " (OS " + fmtNum(o.n) + ") está pronto para retirada." + (saldo(o) ? " Valor a pagar: " + brl(saldo(o)) + "." : "");
    else if (o.st === "entregue") t = ref + "Obrigado por confiar na gente! Seu serviço (OS " + fmtNum(o.n) + ") tem garantia de " + D.cfg.garantia + " dias.";
    else t = ref + "Sobre a OS " + fmtNum(o.n) + " do seu " + ap + ": ";
    return "https://wa.me/" + n + "?text=" + encodeURIComponent(t);
  }
  function demo() {
    D.cfg.nome = D.cfg.nome || "Tec Cell Centro"; D.cfg.tel = D.cfg.tel || "12992498702";
    var h = 3600000, now = Date.now();
    [["Marcos Pereira", "12991110001", "Celular", "Samsung", "Galaxy A32", "Tela quebrada", [["Troca de tela", 280], ["Película", 20]], 100, "pronto", 5],
     ["Ana Beatriz", "12991110002", "Celular", "Apple", "iPhone 11", "Não carrega", [["Troca do conector de carga", 190]], 0, "aguardando", 3],
     ["Roberto Lima", "12991110003", "Notebook", "Dell", "Inspiron 15", "Lento e esquentando", [["Limpeza e pasta térmica", 120], ["SSD 240 GB", 180]], 150, "reparo", 30],
     ["Fernanda Souza", "12991110004", "Celular", "Motorola", "Moto G60", "Bateria dura pouco", [["Troca de bateria", 130]], 130, "entregue", 52],
     ["Diego Alves", "12991110005", "Tablet", "Samsung", "Tab A7", "Não liga", [], 0, "recebido", 1]].forEach(function (x) {
      var ts = now - x[9] * h, o = { id: uid(), n: D.prox++, cli: { n: x[0], tel: x[1] }, ap: { tipo: x[2], marca: x[3], modelo: x[4] }, defeito: x[5], acess: "", obs: "", itens: x[6].map(function (i) { return { d: i[0], v: i[1] }; }), sinal: x[7], st: x[8], ts: ts, hist: [{ s: "recebido", ts: ts }] };
      var ord = ["recebido", "aguardando", "reparo", "pronto", "entregue"], idx = ord.indexOf(x[8]);
      for (var i = 1; i <= idx; i++) o.hist.push({ s: ord[i], ts: ts + i * h });
      D.os.push(o);
    }); salvar();
  }
  return { ST: ST, st: st, D: function () { return D; }, salvar: salvar, esc: esc, dataHora: dataHora, dataCurta: dataCurta, dig: dig, maskFone: maskFone, num: num, brl: brl, get: get, total: total, saldo: saldo, fmtNum: fmtNum, add: add, setSt: setSt, addItem: addItem, rmItem: rmItem, setSinal: setSinal, del: del, lista: lista, resumo: resumo, garantiaAte: garantiaAte, linkWa: linkWa, demo: demo,
    exportar: function () { return JSON.stringify(D); },
    importar: function (t) { var x = JSON.parse(t); if (!x || !x.cfg || !Array.isArray(x.os)) throw new Error("arquivo inválido"); D = x; D.prox = D.prox || D.os.length + 1; salvar(); } };
})();
