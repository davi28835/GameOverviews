const express = require("express");
const session = require("express-session");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_SENHA = process.env.ADMIN_SENHA || "18922()()()()"; // troque isso!

// Middlewares
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(session({
  secret: process.env.SESSION_SECRET || "troque-este-segredo",
  resave: false,
  saveUninitialized: true,
  cookie: { maxAge: 1000 * 60 * 60 } // 1h
}));

// DB
const db = new sqlite3.Database(path.join(__dirname, "meusgames.db"));
db.serialize(() => {
  db.run("CREATE TABLE IF NOT EXISTS games (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, descricao TEXT)");
  db.run("CREATE TABLE IF NOT EXISTS infos (id INTEGER PRIMARY KEY AUTOINCREMENT, game_id INTEGER, tipo TEXT, valor TEXT, FOREIGN KEY (game_id) REFERENCES games(id))");
});

function layout(title, body) {
  return `<!doctype html>
  <html lang="pt-br">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>${title}</title>
      <style>
        body { font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; margin:0; background:#0f172a; color:#e2e8f0; }
        header, footer { padding:16px 24px; background:#111827; position:sticky; top:0; }
        main { padding:24px; max-width: 900px; margin: 0 auto; }
        a { color:#93c5fd; text-decoration:none; }
        .card { background:#111827; border:1px solid #1f2937; border-radius:16px; padding:16px; margin-bottom:16px; }
        .btn { padding:10px 14px; border-radius:10px; border:1px solid #334155; background:#1f2937; color:#e2e8f0; cursor:pointer; }
        .btn:hover { background:#374151; }
        input, textarea { width:100%; padding:10px; border-radius:10px; border:1px solid #334155; background:#0b1220; color:#e2e8f0; margin:6px 0 12px; }
        ul { padding-left: 18px; }
        .muted { color:#94a3b8; font-size: 14px; }
        .row { display:flex; gap:16px; flex-wrap: wrap; }
        .grow { flex: 1 1 300px; }
      </style>
    </head>
    <body>
      <header>
        <div style="display:flex; gap:16px; align-items:center;">
          <a href="/" style="font-weight:700;">🎮 Wiki de Games</a>
          <span class="muted">|</span>
          <a href="/criar">Área secreta</a>
        </div>
      </header>
      <main>${body}</main>
      <footer class="muted">Feito por você • Node.js + SQLite</footer>
    </body>
  </html>`;
}

// Home: lista jogos e infos
app.get("/", (req, res) => {
  db.all("SELECT * FROM games ORDER BY id DESC", [], (err, jogos) => {
    if (err) return res.status(500).send(layout("Erro", "<p>Erro ao carregar jogos.</p>"));
    if (jogos.length === 0) return res.send(layout("Jogos", "<p>Nenhum jogo cadastrado.</p>"));

    let pending = jogos.length;
    let sections = [];
    jogos.forEach(j => {
      db.all("SELECT tipo, valor FROM infos WHERE game_id = ? ORDER BY id ASC", [j.id], (e2, infos) => {
        const detalhes = infos.map(i => `<li><b>${i.tipo}:</b> ${i.valor}</li>`).join("") || "<li class='muted'>Sem informações</li>";
        sections.push(`<div class="card"><h2>${j.nome}</h2><p class="muted">${j.descricao || ""}</p><ul>${detalhes}</ul></div>`);
        pending--;
        if (pending === 0) {
          res.send(layout("Jogos", sections.join("")));
        }
      });
    });
  });
});

// Tela da área secreta: se não logado, pede senha
app.get("/criar", (req, res) => {
  if (req.session && req.session.isAdmin) {
    const body = `
    <div class="row">
      <div class="card grow">
        <h2>Adicionar Jogo</h2>
        <form method="POST" action="/adicionar-jogo">
          <input type="text" name="nome" placeholder="Nome do jogo" required>
          <textarea name="descricao" placeholder="Descrição (opcional)"></textarea>
          <button class="btn" type="submit">Salvar Jogo</button>
        </form>
      </div>
      <div class="card grow">
        <h2>Adicionar Informação a um Jogo</h2>
        <form method="POST" action="/adicionar-info">
          <input type="number" name="game_id" placeholder="ID do jogo" required>
          <input type="text" name="tipo" placeholder="Tipo (ex: Data de lançamento)" required>
          <input type="text" name="valor" placeholder="Valor (ex: Ainda não confirmada)" required>
          <button class="btn" type="submit">Salvar Informação</button>
        </form>
        <p class="muted">Dica: Veja os IDs na página inicial.</p>
      </div>
    </div>
    <form method="POST" action="/logout"><button class="btn" type="submit">Sair da Área Secreta</button></form>
    `;
    return res.send(layout("Área Secreta", body));
  }
  const body = `
    <div class="card">
      <h2>Área Secreta</h2>
      <form method="POST" action="/criar">
        <input type="password" name="adminSenha" placeholder="Digite a senha do admin" required>
        <button class="btn" type="submit">Entrar</button>
      </form>
      <p class="muted">Dica: defina sua senha segura via variável de ambiente <code>ADMIN_SENHA</code>.</p>
    </div>`;
  res.send(layout("Área Secreta", body));
});

// Validação da senha
app.post("/criar", (req, res) => {
  const senha = (req.body && req.body.adminSenha) || "";
  if (senha === ADMIN_SENHA) {
    req.session.isAdmin = true;
    return res.redirect("/criar");
  }
  return res.status(403).send(layout("Acesso negado", "<p>Senha incorreta.</p><p><a href='/criar'>Tentar novamente</a></p>"));
});

// Adicionar jogo
app.post("/adicionar-jogo", (req, res) => {
  if (!(req.session && req.session.isAdmin)) return res.status(403).send(layout("Acesso negado", "<p>Apenas admin.</p>"));
  const { nome, descricao } = req.body;
  if (!nome) return res.send(layout("Erro", "<p>Nome é obrigatório.</p>"));
  db.run("INSERT INTO games (nome, descricao) VALUES (?, ?)", [nome, descricao || ""], (err) => {
    if (err) return res.status(500).send(layout("Erro", "<p>Erro ao salvar jogo.</p>"));
    res.redirect("/");
  });
});

// Adicionar info
app.post("/adicionar-info", (req, res) => {
  if (!(req.session && req.session.isAdmin)) return res.status(403).send(layout("Acesso negado", "<p>Apenas admin.</p>"));
  const { game_id, tipo, valor } = req.body;
  if (!game_id || !tipo || !valor) return res.send(layout("Erro", "<p>Todos os campos são obrigatórios.</p>"));
  db.run("INSERT INTO infos (game_id, tipo, valor) VALUES (?, ?, ?)", [game_id, tipo, valor], (err) => {
    if (err) return res.status(500).send(layout("Erro", "<p>Erro ao salvar informação.</p>"));
    res.redirect("/");
  });
});

// Logout
app.post("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
