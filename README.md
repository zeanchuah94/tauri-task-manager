Tauri + React + TypeScript + Tailwind CSS + SQLite + Vite

## コンセプト
Tauriでクロスプラットフォームで使えるWebアプリができると聞いたので試しに作ってみた

##  はじめ方

### 前提条件

- Node.js v20
- Rust
- npm

### インストール

```bash
git clone <repository-url>
cd task-manager

npm install

# 開発モード
npm run tauri dev
```

### ビルド

```bash
# アプリをビルド
npm run tauri build
```

ビルドされたアプリは `src-tauri/target/release/bundle/` に出力されます。
