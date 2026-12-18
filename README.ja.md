# Spicetify Better Output Changer

[**English**](./README.md) | [**日本語**](./README.ja.md)

Spotifyデスクトップ版の **Settings → Output (Beta)**（出力デバイス切り替え）と **Exclusive Mode（排他モード）** を、右下の **Connect（デバイスに接続）パネル** 内から直接操作できるようにする [Spicetify](https://spicetify.app/) 拡張機能。

ヘッドホン・スピーカー・外部USB DACの切り替えだけでなく、**ビットパーフェクト再生のための Exclusive Mode（排他モード）のON/OFF** も、わざわざ設定画面を開くことなくConnectパネルから**ワンクリックで即切り替え**できる。

![Preview](./assets/preview.png)

## 主な特徴

- **Exclusive Mode（排他モード）をワンクリックで即切り替え**：高音質・ビットパーフェクト再生ができる Exclusive Mode は、ONにすると他アプリ（Discord・通話・YouTube・ゲーム等）の音が鳴らなくなるため、頻繁にON/OFFを切り替えたくなる機能だ。本拡張機能なら、設定画面を往復せずにConnectパネル下部のスイッチ一発で切り替えられる。
- **出力デバイスのワンクリック切り替え**：Connectパネル内の `This computer` 直下に、`System default` および接続中の全ローカル出力デバイスを一覧表示。設定画面のプルダウンより少ない手数で即座に切り替え可能。
- **"No other devices found"欄の非表示**：他のSpotify Connect機器が見つからない時に表示されるトラブルシューティング案内を自動で非表示にし、空きスペースを有効活用（同一ネットワーク上にスマホ等のConnect機器が現れた場合は、Output欄の下に共存して表示）。
- **デバイス名の2段分割と自動アイコン判別**：`Headphones (Realtek(R) Audio)` のように長くなりがちなWindowsのデバイス名を「メイン名」と「括弧内の詳細名」の2段に自動分割し、名称からヘッドホン・モニター・スピーカー等のアイコンを自動判別。
- **パネル内オプション設定**：`Output` 見出し右側のスライダーアイコンから、コード編集なしで表示オプションをその場で切り替え・保存可能（Marketplaceからの導入にも対応）。
- **テーマカラーの自動追従とCSSカスタマイズ**：現在適用しているSpicetify / Marketplaceテーマのアクセントカラーに `color-mix` で自動追従。さらに `--sp-output-*` CSS変数で細部のデザインを自由に上書き可能。
- **ホットプラグ・リアルタイム同期**：USB DACやBluetooth機器の抜き差し、設定画面側での変更イベントをリアルタイムに検知して表示を更新。

## 動作要件

- **Windows** または **macOS** 版の **Spotify Desktop**（ネイティブの `Settings → Output (Beta)` / `ExclusiveModeAPI` が搭載されたversion）
  > ※ Linux版Spotifyクライアントにはネイティブの出力デバイス切り替えAPIが存在しないため非対応。
- **Spicetify CLI** `v2.38.0` 以降

## インストール方法

### 方法1：Spicetify Marketplace から導入（推奨）

1. Spotify内の **Marketplace** を開く。
2. **Extensions** タブで **Spicetify Better Output Changer** を検索する。
3. **Install** をクリックし、表示に従ってリロードする。

### 方法2：手動インストール（CLI）

#### Windows (PowerShell)

リポジトリをクローンして付属スクリプトを実行する：

```powershell
git clone https://github.com/kazeaisu/spicetify-better-output-changer.git
cd spicetify-better-output-changer
.\scripts\install.ps1
```

または、`connectOutput.js` を `%APPDATA%\spicetify\Extensions\` にコピーして以下を実行する：

```powershell
spicetify config extensions connectOutput.js
spicetify apply
```

#### macOS (Bash / Zsh)

```bash
git clone https://github.com/kazeaisu/spicetify-better-output-changer.git
cd spicetify-better-output-changer
chmod +x scripts/install.sh
./scripts/install.sh
```

### アンインストール方法

- **Marketplace**：Marketplace上の **Spicetify Better Output Changer** の削除ボタンから。
- **CLI**：
  ```bash
  spicetify config extensions connectOutput.js-
  spicetify apply
  ```
  （または Windows なら `.\scripts\uninstall.ps1`、macOS なら `./scripts/uninstall.sh` を実行）

## パネル内の表示オプション

Connectパネル内の `Output` 見出し右から設定可能（`localStorage`に保存）。

| 項目 | 初期値 | 説明 |
| :--- | :---: | :--- |
| **「他のデバイスが見つかりません」を隠す** | `ON` | 他のSpotify Connect機器がない時のトラブルシューティング欄を非表示にする。 |
| **デバイス名を2段に分けて表示** | `ON` | `ヘッドホン (USB DAC)` のような名前をメイン名と詳細名の2行に分割する。 |
| **排他モード (Exclusive mode) を表示** | `ON` | Outputカード下部に排他モードのトグルスイッチを表示する。 |
| **規定デバイス選択中も排他モード欄を残す** | `ON` | `System default` 選択時も排他モード欄を無効状態で残し、切り替え時のレイアウトのガタつきを防ぐ。 |
| **未接続の記憶済みデバイスも表示** | `OFF` | 現在接続されていない過去の記憶済みデバイス（`present: false`）も一覧に含める。 |
| **Betaバッジを表示** | `OFF` | `Output` 見出しの横に `Beta` バッジを表示する。 |

## CSSによるデザイン調整

すべての要素に固定のクラス名と `.spicetify-output-section` 上のCSS変数を割り当ててある。`user.css` や Spicetify Marketplace の **Custom CSS** から以下のように上書き可能：

```css
.spicetify-output-section {
  --sp-output-accent: var(--text-bright-accent, var(--spice-button, #1ed760));
  --sp-output-text: var(--text-base, var(--spice-text, #ffffff));
  --sp-output-subtext: var(--text-subdued, var(--spice-subtext, #b3b3b3));
  --sp-output-card-bg: var(--background-elevated-base, var(--spice-card));
  --sp-output-hover-bg: color-mix(in srgb, var(--sp-output-text) 8%, transparent);
  --sp-output-active-bg: color-mix(in srgb, var(--sp-output-accent) 14%, transparent);
  --sp-output-divider: color-mix(in srgb, var(--sp-output-text) 10%, transparent);
  --sp-output-radius: 8px;
  --sp-output-row-radius: 6px;
}
```

## ライセンス

[MIT License](./LICENSE)
