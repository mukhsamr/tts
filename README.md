# TTS Puzzle

Game teka-teki silang berbasis SvelteKit dan Cloudflare Worker. Soal dibuat di `/puzzles/new`, disimpan ke Cloudflare D1, lalu dimainkan dari link `/puzzles/[id]`.

## Commands

```sh
bun install
bun run dev
bun run check
bun run build
```

## D1

Local migration:

```sh
bun run db:migrate:local
```

Remote migration:

```sh
bun run db:migrate:remote
```

Sebelum deploy remote pertama, buat D1 `tts-db` di Cloudflare lalu ganti `database_id` di `wrangler.jsonc` dengan ID asli dari Cloudflare.

## Deploy Worker

```sh
bun run build
bun run deploy
```
