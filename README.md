# LINKGO

我想建立一個類似 Linktree 的多用戶個人連結彙整平台（Link-in-Bio MVP）。請使用 React、Tailwind CSS 與 Supabase 幫我建立基礎架構：

1. 資料庫設計（Supabase）：

   - 建立 `profiles` 資料表：包含 `id` (關聯 auth.users)、`username` (唯一值, 小寫英數字)、`display_name` (顯示名稱)、`bio` (簡介)、`avatar_url` (頭像網址)、`theme` (預設為 'light')。

   - 建立 `links` 資料表：包含 `id`、`user_id` (關聯 profiles.id)、`title` (連結標題)、`url` (目標網址)、`position` (整數，用來控制排序)、`is_active` (布林值，預設 true)。

   - 設定好 RLS (Row Level Security) 權限：所有人都可以讀取 `profiles` 與 `is_active = true` 的 `links`，但只有該帳號本人可以新增、修改、刪除自己的資料。

2. 頁面與路由規劃：

   - 首頁 (`/`)：簡潔的產品介紹頁，包含「輸入想要的 username 並立即註冊」的引導框，以及登入/註冊按鈕。

   - 登入註冊頁 (`/auth`)：支援 Email 註冊與登入。註冊成功後若尚未設定 username，引導至設定頁面。

   - 管理後台 (`/admin`)：採用左右雙欄設計。左側為「連結管理區」（可新增連結、開關顯示、刪除、上下移動順序）與「個人資料編輯區」；右側為「手機即時預覽框（Live Preview）」，左側修改時右側要同步即時變化。

   - 公開展示頁 (`/:username`)：模仿 Linktree 的手機版置中卡片排版，顯示頭像、顯示名稱、簡介，以及所有啟用中的連結按鈕。若查無此 username 則顯示友善的 404 頁面。

請先幫我建立資料庫 Schema 並完成這四個核心頁面的基礎功能。

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://linkbell.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3998330c-22e8-4095-90fe-acdea5baef33).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
