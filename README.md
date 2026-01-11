# 🛡️ Super Admin - Frontend

Painel de controle para Super Administradores.

## Funcionalidades

- **Dashboard** - Estatísticas do sistema
- **Escolas** - Aprovar/rejeitar registros

## Instalação

```bash
npm install
cp .env.example .env
npm run dev
```

## Deploy na Vercel

- Framework: Vite
- `VITE_API_URL` = URL da API super-admin

## Páginas

| Rota | Descrição |
|------|-----------|
| `/login` | Login com token JWT |
| `/` | Dashboard |
| `/escolas` | Gestão de escolas |
