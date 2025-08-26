# Wiki de Games (Node.js + SQLite)

Projeto simples para cadastrar informações de jogos e exibir para todo mundo. 
Área secreta protegida por senha para o admin.

## Rodar localmente
```bash
cd site-games
npm install
# defina sua senha admin e um segredo de sessão (opcional)
ADMIN_SENHA="minhaSenhaSuperSecreta" SESSION_SECRET="troque-este-segredo" npm start
# depois acesse http://localhost:3000
```

## Estrutura
- `/` lista os jogos e informações
- `/criar` área secreta (pedirá a senha)
- ao logar, você pode adicionar **jogos** e **informações**

## Banco de dados
- Arquivo: `meusgames.db` (SQLite) já vem com:
  - Hollow Knight: Silksong
    - Data de lançamento: Ainda não confirmada
    - Plataformas: PC, Switch

## Dicas
- Troque a senha padrão definindo a variável `ADMIN_SENHA`.
- Para hospedar (Render, Railway etc.), suba o repositório com estes arquivos.
- Se quiser mudar para MySQL, me peça um script de migração.
