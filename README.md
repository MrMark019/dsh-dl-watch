# dsh-dl-watch

A [DeepSeek Harness (DSH)](https://github.com/deepseek) plugin that puts a live download-status strip above the chat composer: aggregate speed, per-file progress bars, ETA — designed for segmented/parallel downloads (llama.cpp GGUF pulls, hf-mirror / ModelScope / huggingface range jobs), but it watches any set of directories you point it at.

![strip demo] (screenshot placeholder)

## Features

- **Live strip** above the composer: `⬇ total MB/s · done/total GB · ETA`, plus one progress row per watched file
- **Both-edge drag handles** — drag left or right to resize (the strip stays centered); double-click a handle to reset to default width; width persists in `localStorage`
- **Collapse to pill** (`▾`) — a tiny `⬇ speed · %` chip; click it to expand; state persists
- **Auto-hide** when every watched file is complete
- **Host HTTP API**: `GET http://127.0.0.1:<port>/status.json` (loopback only, CORS `*`) — usable from any browser tab, not just the GUI

## How it decides "done"

For each watched entry:

| Signal | Meaning |
|---|---|
| `dir` exists with part files | bytes summed = downloaded-so-far (resume-friendly) |
| `merged` file exists with size == `total` | file complete (exact byte count; verify SHA256 yourself) |
| merged size != total | falls back to `dir` bytes |

Speed is an EMA over the delta between polls (client polls every 2 s).

## Install

Prerequisite: a DSH profile that supports bundles (desktop/web/headless).

```powershell
# from inside your DSH profile (Plugin Manager -> install from directory), or:
cd "$env:USERPROFILE\.dsh\profiles\desktop"
pnpm add git+https://github.com/MrMark019/dsh-dl-watch.git
```

Then enable `dsh-dl-watch` in Plugin Manager (or `set_bundle`), and restart DSH.

## Configure

The shipped patch starts **dormant** (empty `watches`). Add entries in your profile's `cordis.patch.yml` under the `dl-watch` row, e.g. watching a 3-shard GGUF download:

```yaml
- id: dl-watch
  name: 'dsh-dl-watch'
  config:
    port: 8090
    watches:
      - label: main
        dir: 'D:/models/_parts_main'
        merged: 'D:/models/repo/Qwen-4B-00001-of-00002.gguf'
        total: 20516282464
      - label: mmproj
        dir: 'D:/models/_parts_mmproj'
        merged: 'D:/models/repo/mmproj-F16.gguf'
        total: 899283200
```

Restart DSH to apply. Pair it with any resumable segmented downloader (curl range loops, aria2, `hf download`) — the plugin only reads the filesystem.

## Limitations

- Port `8090` is hardcoded in `client.js` (must match `config.port`).
- The page must be served over `http://127.0.0.1` (or localhost) — browsers block `http` fetches from an `https` origin (e.g. remote access over a domain).
- Exact-size match marks a file complete; it does not verify hashes.
- One HTTP server per DSH host process; pick a free port if 8090 is taken.

## License

MIT
