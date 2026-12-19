// NAME: Spicetify Better Output Changer
// AUTHOR: kazeaisu
// DESCRIPTION: Switch local audio output devices and toggle bit-perfect Exclusive Mode in 1 click directly inside Spotify's Connect panel.

(function connectOutputExtension() {
  const STORAGE_KEY = "spicetify-connect-output:config";
  const DEFAULT_ID = "default";
  const MAX_INIT_RETRIES = 80; // ~12s max wait for unsupported platforms (e.g. Linux / older Spotify)

  // ============================================================================
  // 1. Default Configuration (persisted in localStorage & editable in UI)
  // ============================================================================
  const DEFAULT_CONFIG = {
    hideNoDevicesTroubleshooting: true,
    splitDeviceName: true,
    showExclusiveMode: true,
    alwaysShowExclusiveMode: true,
    showEqualizerToggle: true,
    showDisconnectedDevices: false,
    showBetaBadge: false,
    exclusiveShortcut: "Ctrl+Shift+E",
  };

  function loadConfig() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_CONFIG };
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_CONFIG, ...(parsed && typeof parsed === "object" ? parsed : {}) };
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  function saveConfig(cfg) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    } catch (err) {
      console.warn("[ConnectOutput] Failed to save config:", err);
    }
  }

  // ============================================================================
  // 2. Styles (Overrideable via Spicetify user.css or Marketplace Custom CSS)
  // ============================================================================
  const STYLES = /* css */ `
    /* Hide "No other devices found" & troubleshooting block when enabled */
    body.sp-hide-connect-troubleshooting #device-picker-section-heading,
    body.sp-hide-connect-troubleshooting [data-testid="device-picker-section-heading"],
    body.sp-hide-connect-troubleshooting [data-testid="device-picker-troubleshooting-list"],
    body.sp-hide-connect-troubleshooting div:has(> [data-testid="device-picker-troubleshooting-list"]) {
      display: none !important;
    }

    /* Flex ordering inside Connect panel ("This computer" -> Output -> Remote devices) */
    .sp-connect-panel-body {
      height: auto !important;
      min-height: min-content !important;
      gap: 16px !important;
    }
    .sp-connect-panel-body > :first-child {
      order: 0;
    }
    .sp-connect-panel-body > #spicetify-connect-output {
      order: 1;
    }
    .sp-connect-panel-body > :nth-child(2) {
      order: 2;
    }

    /* Themeable CSS Custom Properties */
    .spicetify-output-section {
      --sp-output-accent: var(--text-bright-accent, var(--spice-button, #1ed760));
      --sp-output-text: var(--text-base, var(--spice-text, #ffffff));
      --sp-output-subtext: var(--text-subdued, var(--spice-subtext, #b3b3b3));
      --sp-output-card-bg: var(--background-elevated-base, var(--spice-card, rgba(255, 255, 255, 0.05)));
      --sp-output-hover-bg: var(--background-elevated-highlight, color-mix(in srgb, var(--sp-output-text) 8%, transparent));
      --sp-output-active-bg: color-mix(in srgb, var(--sp-output-accent) 14%, transparent);
      --sp-output-divider: color-mix(in srgb, var(--sp-output-text) 10%, transparent);
      --sp-output-radius: 8px;
      --sp-output-row-radius: 6px;

      display: flex;
      flex-direction: column;
      gap: 10px;
      width: 100%;
    }

    /* Header */
    .spicetify-output-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 4px;
    }

    .spicetify-output-title-group {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .spicetify-output-title {
      margin: 0;
      font-size: 0.875rem;
      font-weight: 700;
      color: var(--sp-output-text);
      letter-spacing: 0.01em;
    }

    .spicetify-output-beta {
      font-size: 0.6875rem;
      font-weight: 700;
      line-height: 1;
      padding: 3px 6px;
      border-radius: 4px;
      background-color: var(--sp-output-accent);
      color: var(--background-base, #000000);
    }

    .spicetify-output-header-actions {
      display: flex;
      align-items: center;
      gap: 2px;
    }

    .spicetify-output-icon-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      padding: 0;
      border: none;
      border-radius: 50%;
      background: transparent;
      color: var(--sp-output-subtext);
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease;
    }

    .spicetify-output-icon-btn:hover,
    .spicetify-output-icon-btn.is-open {
      background-color: var(--sp-output-hover-bg);
      color: var(--sp-output-text);
    }

    .spicetify-output-icon-btn.is-open {
      color: var(--sp-output-accent);
    }

    /* Inline Options Drawer */
    .spicetify-output-options {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 8px 10px;
      background-color: var(--sp-output-card-bg);
      border-radius: var(--sp-output-radius);
      border: 1px solid var(--sp-output-divider);
    }

    .spicetify-output-option-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 5px 4px;
      border-radius: 4px;
      cursor: pointer;
      user-select: none;
      font-size: 0.75rem;
      color: var(--sp-output-text);
    }

    .spicetify-output-option-row:hover {
      background-color: var(--sp-output-hover-bg);
    }

    .spicetify-output-option-checkbox {
      accent-color: var(--sp-output-accent);
      width: 14px;
      height: 14px;
      margin: 0;
      cursor: pointer;
      flex-shrink: 0;
    }

    .spicetify-output-shortcut-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 4px 4px;
      margin-top: 2px;
      border-top: 1px solid var(--sp-output-divider);
      font-size: 0.75rem;
      color: var(--sp-output-text);
    }

    .spicetify-output-shortcut-controls {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }

    .spicetify-output-shortcut-btn {
      padding: 3px 8px;
      border-radius: 4px;
      border: 1px solid var(--sp-output-divider);
      background: color-mix(in srgb, var(--sp-output-text) 6%, transparent);
      color: var(--sp-output-text);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.6875rem;
      line-height: 1.3;
      cursor: pointer;
      transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
    }

    .spicetify-output-shortcut-btn:hover {
      background: var(--sp-output-hover-bg);
      border-color: color-mix(in srgb, var(--sp-output-text) 25%, transparent);
    }

    .spicetify-output-shortcut-btn.is-recording {
      border-color: var(--sp-output-accent);
      color: var(--sp-output-accent);
      background: var(--sp-output-active-bg);
    }

    .spicetify-output-shortcut-clear {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
      padding: 0;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: var(--sp-output-subtext);
      font-size: 0.875rem;
      line-height: 1;
      cursor: pointer;
    }

    .spicetify-output-shortcut-clear:hover {
      background: var(--sp-output-hover-bg);
      color: var(--sp-output-text);
    }

    .spicetify-output-settings-link {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      margin-top: 2px;
      padding: 6px 4px 2px;
      border: none;
      border-top: 1px solid var(--sp-output-divider);
      background: transparent;
      color: var(--sp-output-subtext);
      font-size: 0.75rem;
      text-align: left;
      cursor: pointer;
      transition: color 0.15s ease;
    }

    .spicetify-output-settings-link:hover {
      color: var(--sp-output-text);
    }

    /* Device List Card */
    .spicetify-output-card {
      display: flex;
      flex-direction: column;
      background-color: var(--sp-output-card-bg);
      border-radius: var(--sp-output-radius);
      padding: 6px;
      gap: 2px;
    }

    .spicetify-output-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
      list-style: none;
      margin: 0;
      padding: 0;
    }

    /* Output Device Row */
    .spicetify-output-item {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      min-height: 46px;
      padding: 8px 10px;
      border: none;
      border-radius: var(--sp-output-row-radius);
      background: transparent;
      color: var(--sp-output-text);
      text-align: left;
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease;
    }

    .spicetify-output-item:hover:not(:disabled) {
      background-color: var(--sp-output-hover-bg);
    }

    .spicetify-output-item.is-active {
      background-color: var(--sp-output-active-bg);
      color: var(--sp-output-accent);
    }

    .spicetify-output-item:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .spicetify-output-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      width: 20px;
      height: 20px;
      color: var(--sp-output-subtext);
      transition: color 0.15s ease;
    }

    .spicetify-output-item:hover:not(:disabled) .spicetify-output-icon {
      color: var(--sp-output-text);
    }

    .spicetify-output-item.is-active .spicetify-output-icon {
      color: var(--sp-output-accent);
    }

    .spicetify-output-labels {
      display: flex;
      flex-direction: column;
      gap: 2px;
      flex: 1;
      min-width: 0;
    }

    .spicetify-output-name {
      font-size: 0.875rem;
      font-weight: 500;
      line-height: 1.25;
      color: inherit;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .spicetify-output-item.is-active .spicetify-output-name {
      font-weight: 700;
    }

    .spicetify-output-detail {
      font-size: 0.75rem;
      line-height: 1.2;
      color: var(--sp-output-subtext);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .spicetify-output-item.is-active .spicetify-output-detail {
      color: var(--sp-output-accent);
      opacity: 0.85;
    }

    .spicetify-output-check {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      width: 16px;
      height: 16px;
      color: var(--sp-output-accent);
      opacity: 0;
      transform: scale(0.85);
      transition: opacity 0.15s ease, transform 0.15s ease;
    }

    .spicetify-output-item.is-active .spicetify-output-check {
      opacity: 1;
      transform: scale(1);
    }

    /* Exclusive Mode Row */
    .spicetify-output-divider {
      height: 1px;
      background-color: var(--sp-output-divider);
      margin: 4px 8px;
    }

    .spicetify-output-exclusive {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 10px;
      border-radius: var(--sp-output-row-radius);
      cursor: pointer;
      user-select: none;
      transition: background-color 0.15s ease, opacity 0.15s ease;
    }

    .spicetify-output-exclusive:hover:not(.is-disabled) {
      background-color: var(--sp-output-hover-bg);
    }

    .spicetify-output-exclusive.is-disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .spicetify-output-exclusive-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .spicetify-output-exclusive-title {
      font-size: 0.8125rem;
      font-weight: 500;
      color: var(--sp-output-text);
    }

    .spicetify-output-exclusive-hint {
      font-size: 0.6875rem;
      color: var(--sp-output-subtext);
    }

    .spicetify-output-exclusive-hint.is-warning {
      color: var(--sp-output-accent);
      opacity: 0.9;
    }

    /* Nested Equalizer sub-row shown when Exclusive mode is ON */
    .spicetify-output-subrow {
      padding-left: 18px;
      padding-top: 6px;
      padding-bottom: 6px;
    }

    .spicetify-output-divider.is-subtle {
      margin: 2px 10px 2px 18px;
      opacity: 0.55;
    }

    /* Toggle Switch */
    .spicetify-output-switch {
      position: relative;
      flex-shrink: 0;
      width: 34px;
      height: 20px;
      border-radius: 999px;
      border: none;
      padding: 0;
      background-color: color-mix(in srgb, var(--sp-output-text) 24%, transparent);
      cursor: inherit;
      transition: background-color 0.18s ease;
    }

    .spicetify-output-switch.is-checked {
      background-color: var(--sp-output-accent);
    }

    .spicetify-output-switch-thumb {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background-color: var(--background-base, #121212);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
      transition: transform 0.18s cubic-bezier(0.3, 0, 0.2, 1);
    }

    .spicetify-output-switch:not(.is-checked) .spicetify-output-switch-thumb {
      background-color: var(--sp-output-text);
    }

    .spicetify-output-switch.is-checked .spicetify-output-switch-thumb {
      transform: translateX(14px);
    }
  `;

  // ============================================================================
  // 3. SVG Icons & Localization Helpers
  // ============================================================================
  const ICONS = {
    defaultDevice: `<svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor"><path d="M0 2.75C0 1.784.784 1 1.75 1h12.5c.966 0 1.75.784 1.75 1.75v7.5A1.75 1.75 0 0 1 14.25 12H1.75A1.75 1.75 0 0 1 0 10.25v-7.5zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h12.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25H1.75zm1.5 12.75A.75.75 0 0 1 4 14.5h8a.75.75 0 0 1 0 1.5H4a.75.75 0 0 1-.75-.75z"/></svg>`,
    speaker: `<svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor"><path d="M11 12.75a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/><path d="M6 2.75C6 1.784 6.783 1 7.75 1h6.5c.966 0 1.75.784 1.75 1.75v11.5A1.75 1.75 0 0 1 14.25 16h-6.5A1.75 1.75 0 0 1 6 14.25V2.75zm1.75-.25a.25.25 0 0 0-.25.25v11.5c0 .138.112.25.25.25h6.5a.25.25 0 0 0 .25-.25V2.75a.25.25 0 0 0-.25-.25h-6.5zm-6 0a.25.25 0 0 0-.25.25v11.5c0 .138.112.25.25.25h2.375V16H1.75A1.75 1.75 0 0 1 0 14.25V2.75C0 1.784.784 1 1.75 1h2.375v1.5H1.75z"/><path d="M12 5.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z"/></svg>`,
    headphones: `<svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1a7 7 0 0 0-7 7v4.25A2.75 2.75 0 0 0 3.75 15h.5A1.75 1.75 0 0 0 6 13.25v-2.5A1.75 1.75 0 0 0 4.25 9H2.5V8a5.5 5.5 0 0 1 11 0v1h-1.75A1.75 1.75 0 0 0 10 10.75v2.5c0 .966.784 1.75 1.75 1.75h.5A2.75 2.75 0 0 0 15 12.25V8a7 7 0 0 0-7-7zm-5.5 9.5h1.75a.25.25 0 0 1 .25.25v2.5a.25.25 0 0 1-.25.25h-.5a1.25 1.25 0 0 1-1.25-1.25V10.5zm11 1.75a1.25 1.25 0 0 1-1.25 1.25h-.5a.25.25 0 0 1-.25-.25v-2.5a.25.25 0 0 1 .25-.25h1.75v1.75z"/></svg>`,
    display: `<svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor"><path d="M1.75 2A1.75 1.75 0 0 0 0 3.75v7.5C0 12.216.784 13 1.75 13h4.5v1.5H4.75a.75.75 0 0 0 0 1.5h6.5a.75.75 0 0 0 0-1.5H9.75V13h4.5A1.75 1.75 0 0 0 16 11.25v-7.5A1.75 1.75 0 0 0 14.25 2H1.75zm-.25 1.75a.25.25 0 0 1 .25-.25h12.5a.25.25 0 0 1 .25.25v7.5a.25.25 0 0 1-.25.25H1.75a.25.25 0 0 1-.25-.25v-7.5z"/></svg>`,
    check: `<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M15.53 2.47a.75.75 0 0 1 0 1.06L4.907 14.153.47 9.716a.75.75 0 0 1 1.06-1.06l3.377 3.376L14.47 2.47a.75.75 0 0 1 1.06 0z"/></svg>`,
    sliders: `<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><path d="M1 3.75A.75.75 0 0 1 1.75 3h7.1a2.25 2.25 0 0 1 4.3 0h1.1a.75.75 0 0 1 0 1.5h-1.1a2.25 2.25 0 0 1-4.3 0h-7.1A.75.75 0 0 1 1 3.75zm10 .75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5zM1.75 11.5a.75.75 0 0 0 0 1.5h1.1a2.25 2.25 0 0 0 4.3 0h7.1a.75.75 0 0 0 0-1.5h-7.1a2.25 2.25 0 0 0-4.3 0h-1.1zm3.25 1.5a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5z"/></svg>`,
    arrowRight: `<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M5.129.62l-.65.76L12.231 8l-7.752 6.62.65.76L13.771 8z"/></svg>`,
  };

  function isJapaneseLocale() {
    const loc = window.Spicetify?.Locale?.getLocale?.() || navigator.language || "";
    return loc.toLowerCase().startsWith("ja");
  }

  function getCustomStrings() {
    if (isJapaneseLocale()) {
      return {
        optionsTooltip: "表示オプション",
        exclusiveHint: "特定のデバイスを選択すると有効化可能",
        eqHintOn: "Bit-perfect再生ではOFFを推奨",
        eqHintOff: "OFF (Bit-perfect)",
        optHideTroubleshooting: "「他のデバイスが見つかりません」を隠す",
        optSplitName: "デバイス名を2段に分けて表示",
        optShowExclusive: "排他モード (Exclusive mode) を表示",
        optAlwaysExclusive: "規定デバイス選択中も排他モード欄を残す",
        optShowEqualizer: "Exclusive mode中にEqualizer切替を表示",
        optShowDisconnected: "未接続の記憶済みデバイスも表示",
        optShowBeta: "Betaバッジを表示",
        shortcutLabel: "排他モード切替キー",
        shortcutNone: "未設定",
        shortcutRecording: "キー入力待ち...",
        shortcutClear: "ショートカットを解除",
        shortcutNeedDevice: "先に特定の出力デバイスを選択してください",
        shortcutToggledOn: "Exclusive mode: ON",
        shortcutToggledOff: "Exclusive mode: OFF",
        openSpotifySettings: "SpotifyのOutput設定を開く",
        errSwitchDevice: "出力デバイスの切り替えに失敗しました",
        errToggleExclusive: "排他モードの切り替えに失敗しました",
        errToggleEqualizer: "Equalizerの切り替えに失敗しました",
      };
    }
    return {
      optionsTooltip: "Display options",
      exclusiveHint: "Select a specific device to enable",
      eqHintOn: "Recommended off for bit-perfect",
      eqHintOff: "Off (bit-perfect)",
      optHideTroubleshooting: 'Hide "No other devices found" section',
      optSplitName: "Split device name into two lines",
      optShowExclusive: "Show Exclusive mode toggle",
      optAlwaysExclusive: "Keep Exclusive mode visible on System default",
      optShowEqualizer: "Show Equalizer toggle in Exclusive mode",
      optShowDisconnected: "Show disconnected devices",
      optShowBeta: "Show Beta badge",
      shortcutLabel: "Exclusive mode shortcut",
      shortcutNone: "None",
      shortcutRecording: "Press keys...",
      shortcutClear: "Clear shortcut",
      shortcutNeedDevice: "Select a specific output device first",
      shortcutToggledOn: "Exclusive mode: ON",
      shortcutToggledOff: "Exclusive mode: OFF",
      openSpotifySettings: "Open Spotify Output settings",
      errSwitchDevice: "Failed to switch audio output device",
      errToggleExclusive: "Failed to toggle Exclusive mode",
      errToggleEqualizer: "Failed to toggle Equalizer",
    };
  }

  function t(key, fallback) {
    return window.Spicetify?.Locale?.get?.(key) || fallback;
  }

  function normalizeId(deviceId) {
    return typeof deviceId === "string" && deviceId.length > 0 ? deviceId : DEFAULT_ID;
  }

  function parseDeviceLabel(rawName, isDefault, shouldSplit) {
    if (isDefault || !shouldSplit || !rawName.endsWith(")")) {
      return { primary: rawName, secondary: "" };
    }
    let depth = 0;
    let openIdx = -1;
    for (let i = rawName.length - 1; i >= 0; i--) {
      const ch = rawName[i];
      if (ch === ")") depth++;
      else if (ch === "(") {
        depth--;
        if (depth === 0) {
          openIdx = i;
          break;
        }
      }
    }
    if (openIdx > 0) {
      const primary = rawName.slice(0, openIdx).trim();
      const secondary = rawName.slice(openIdx + 1, -1).trim();
      if (primary && secondary) {
        return { primary, secondary };
      }
    }
    return { primary: rawName, secondary: "" };
  }

  function pickIconSvg(rawName, isDefault) {
    if (isDefault) return ICONS.defaultDevice;
    const lower = rawName.toLowerCase();
    if (/(headphone|headset|earphone|earbud|airpods|buds|ヘッドホン|ヘッドセット|イヤホン)/.test(lower)) {
      return ICONS.headphones;
    }
    if (/(display|monitor|hdmi|tv|nvidia|amd high definition|ディスプレイ|モニター)/.test(lower)) {
      return ICONS.display;
    }
    return ICONS.speaker;
  }

  // ============================================================================
  // 4. Spotify Internal Output API (ExclusiveModeAPI) Resolution
  // ============================================================================
  function normalizeKeyName(key) {
    if (!key) return "";
    if (key === " ") return "Space";
    if (key.length === 1) return key.toUpperCase();
    return key;
  }

  function eventToShortcut(e) {
    const ignored = ["Control", "Shift", "Alt", "Meta", "OS"];
    if (ignored.includes(e.key)) return null;
    const parts = [];
    if (e.ctrlKey) parts.push("Ctrl");
    if (e.altKey) parts.push("Alt");
    if (e.shiftKey) parts.push("Shift");
    if (e.metaKey) parts.push("Meta");
    parts.push(normalizeKeyName(e.key));
    return parts.join("+");
  }

  function isEditableTarget(target) {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
  }

  function parseShortcut(str) {
    if (typeof str !== "string" || !str.trim()) return null;
    const tokens = str.split("+").map((p) => p.trim()).filter(Boolean);
    if (!tokens.length) return null;
    const spec = { ctrl: false, alt: false, shift: false, meta: false, key: "" };
    for (const tok of tokens) {
      const lower = tok.toLowerCase();
      if (lower === "ctrl" || lower === "control") spec.ctrl = true;
      else if (lower === "alt" || lower === "option") spec.alt = true;
      else if (lower === "shift") spec.shift = true;
      else if (lower === "meta" || lower === "cmd" || lower === "command") spec.meta = true;
      else spec.key = normalizeKeyName(tok);
    }
    return spec.key ? spec : null;
  }

  function matchesShortcut(e, shortcutStr) {
    const spec = parseShortcut(shortcutStr);
    if (!spec) return false;
    return (
      !!e.ctrlKey === spec.ctrl &&
      !!e.altKey === spec.alt &&
      !!e.shiftKey === spec.shift &&
      !!e.metaKey === spec.meta &&
      normalizeKeyName(e.key) === spec.key
    );
  }

  function resolveExclusiveModeAPI() {
    if (window.Spicetify?.Platform?.ExclusiveModeAPI) {
      return window.Spicetify.Platform.ExclusiveModeAPI;
    }
    const map = window.Spicetify?.Platform?.Registry?._map;
    if (map) {
      for (const [sym] of map.entries()) {
        if (sym?.description === "ExclusiveModeAPI") {
          try {
            return window.Spicetify.Platform.Registry.resolve(sym);
          } catch {
            return null;
          }
        }
      }
    }
    return null;
  }

  function resolveEqualizerAPI() {
    if (window.Spicetify?.Platform?.EqualizerAPI) {
      return window.Spicetify.Platform.EqualizerAPI;
    }
    if (typeof window.Spicetify?._platform?.getEqualizerAPI === "function") {
      try {
        return window.Spicetify._platform.getEqualizerAPI();
      } catch {
        return null;
      }
    }
    const map = window.Spicetify?.Platform?.Registry?._map;
    if (map) {
      for (const [sym] of map.entries()) {
        if (sym?.description === "EqualizerAPI") {
          try {
            return window.Spicetify.Platform.Registry.resolve(sym);
          } catch {
            return null;
          }
        }
      }
    }
    return null;
  }

  // ============================================================================
  // 5. Initialization, Event Subscriptions & DOM Lifecycle
  // ============================================================================
  let retries = 0;
  function init() {
    const api = resolveExclusiveModeAPI();
    const eqApi = resolveEqualizerAPI();
    const eqSupported = !!(eqApi && (eqApi.isSupported?.() ?? true) && typeof eqApi.setEnabledState === "function");
    if (!api || !window.Spicetify?.Platform) {
      if (++retries <= MAX_INIT_RETRIES) {
        setTimeout(init, 150);
      } else {
        console.warn(
          "[ConnectOutput] ExclusiveModeAPI is unavailable on this Spotify build or OS."
        );
      }
      return;
    }

    // Clean up any prior instance if hot-reloaded or loaded twice
    if (typeof window.__spicetifyConnectOutputCleanup === "function") {
      window.__spicetifyConnectOutputCleanup();
    }

    let config = loadConfig();

    let styleEl = document.getElementById("spicetify-connect-output-style");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "spicetify-connect-output-style";
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = STYLES;

    function syncBodyClasses() {
      document.body.classList.toggle(
        "sp-hide-connect-troubleshooting",
        !!config.hideNoDevicesTroubleshooting
      );
    }
    syncBodyClasses();

    const state = {
      selectedId: normalizeId(api.selectedAudioDevice?.()),
      exclusiveEnabled: !!api.exclusiveModeEnabled?.(),
      equalizerEnabled: false,
      rawDevices: api.audioDevices?.() || [],
      optionsOpen: false,
      recordingShortcut: false,
      busy: false,
    };

    api.getSelectedAudioOutputDevice?.().then((id) => {
      const next = normalizeId(id);
      if (next !== state.selectedId) {
        state.selectedId = next;
        renderAllMounted();
      }
    }).catch(() => {});

    api.getExclusiveModeEnabled?.().then((enabled) => {
      const next = !!enabled;
      if (next !== state.exclusiveEnabled) {
        state.exclusiveEnabled = next;
        renderAllMounted();
      }
    }).catch(() => {});

    const unsubscribers = [];
    const events = api.getEvents?.();
    if (events?.addListener) {
      const u1 = events.addListener("deviceListChanged", (ev) => {
        state.rawDevices = ev?.data?.devices || api.audioDevices?.() || [];
        renderAllMounted();
      });
      const u2 = events.addListener("selectedDeviceChanged", (ev) => {
        state.selectedId = normalizeId(ev?.data?.deviceId);
        if (state.selectedId === DEFAULT_ID) {
          state.exclusiveEnabled = false;
        }
        renderAllMounted();
      });
      const u3 = events.addListener("exclusiveModeChanged", (ev) => {
        state.exclusiveEnabled = !!ev?.data?.enabled;
        renderAllMounted();
      });
      [u1, u2, u3].forEach((u) => {
        if (typeof u === "function") unsubscribers.push(u);
      });
    }

    if (eqSupported && typeof eqApi.subscribeToEnabledState === "function") {
      try {
        const uEq = eqApi.subscribeToEnabledState((enabled) => {
          const next = !!enabled;
          if (next !== state.equalizerEnabled) {
            state.equalizerEnabled = next;
            renderAllMounted();
          }
        });
        if (typeof uEq === "function") unsubscribers.push(uEq);
      } catch (err) {
        console.warn("[ConnectOutput] Failed to subscribe to EqualizerAPI:", err);
      }
    }

    function updateConfigKey(key, value) {
      config = { ...config, [key]: value };
      saveConfig(config);
      syncBodyClasses();
      renderAllMounted();
    }

    function buildDeviceItems() {
      const items = [
        {
          id: DEFAULT_ID,
          rawName: t("desktop.settings.output-device.system-default", "System default"),
          present: true,
          isDefault: true,
        },
      ];
      for (const dev of state.rawDevices) {
        if (!dev || !dev.id || !dev.description) continue;
        const isSelected = dev.id === state.selectedId;
        if (!config.showDisconnectedDevices && !dev.present && !isSelected) continue;
        items.push({
          id: dev.id,
          rawName: dev.description,
          present: !!dev.present,
          isDefault: false,
        });
      }
      return items;
    }

    async function handleSelectDevice(targetId) {
      if (state.busy || targetId === state.selectedId) return;
      state.busy = true;
      const prevId = state.selectedId;
      state.selectedId = targetId;
      if (targetId === DEFAULT_ID) {
        state.exclusiveEnabled = false;
      }
      renderAllMounted();

      try {
        await api.setSelectedAudioOutputDevice(targetId === DEFAULT_ID ? "" : targetId);
        if (targetId === DEFAULT_ID && api.exclusiveModeEnabled?.()) {
          await api.setExclusiveModeEnabled(false);
        }
      } catch (err) {
        console.error("[ConnectOutput] Failed to switch output device:", err);
        state.selectedId = prevId;
        window.Spicetify?.showNotification?.(getCustomStrings().errSwitchDevice, true);
      } finally {
        state.busy = false;
        renderAllMounted();
      }
    }

    async function handleToggleExclusive(showToast = false) {
      if (state.busy) return;
      if (state.selectedId === DEFAULT_ID) {
        if (showToast) {
          window.Spicetify?.showNotification?.(getCustomStrings().shortcutNeedDevice, true);
        }
        return;
      }
      state.busy = true;
      const next = !state.exclusiveEnabled;
      state.exclusiveEnabled = next;
      renderAllMounted();

      try {
        await api.setExclusiveModeEnabled(next);
        if (showToast) {
          const s = getCustomStrings();
          window.Spicetify?.showNotification?.(
            next ? s.shortcutToggledOn : s.shortcutToggledOff
          );
        }
      } catch (err) {
        console.error("[ConnectOutput] Failed to toggle exclusive mode:", err);
        state.exclusiveEnabled = !next;
        window.Spicetify?.showNotification?.(getCustomStrings().errToggleExclusive, true);
      } finally {
        state.busy = false;
        renderAllMounted();
      }
    }

    function handleToggleEqualizer() {
      if (!eqSupported) return;
      const next = !state.equalizerEnabled;
      state.equalizerEnabled = next;
      renderAllMounted();

      try {
        eqApi.setEnabledState(next);
      } catch (err) {
        console.error("[ConnectOutput] Failed to toggle Equalizer:", err);
        state.equalizerEnabled = !next;
        window.Spicetify?.showNotification?.(getCustomStrings().errToggleEqualizer, true);
        renderAllMounted();
      }
    }

    function openOutputSettings() {
      window.Spicetify?.Platform?.History?.push?.(
        "/preferences?highlight=output_device_selection"
      );
    }

    function createSectionElement() {
      const section = document.createElement("section");
      section.id = "spicetify-connect-output";
      section.className = "spicetify-output-section";
      section.setAttribute("aria-label", "Audio Output");
      return section;
    }

    function renderOptionsDrawer(strings) {
      const drawer = document.createElement("div");
      drawer.className = "spicetify-output-options";

      const optionDefs = [
        ["hideNoDevicesTroubleshooting", strings.optHideTroubleshooting],
        ["splitDeviceName", strings.optSplitName],
        ["showExclusiveMode", strings.optShowExclusive],
        ["alwaysShowExclusiveMode", strings.optAlwaysExclusive],
        ["showEqualizerToggle", strings.optShowEqualizer],
        ["showDisconnectedDevices", strings.optShowDisconnected],
        ["showBetaBadge", strings.optShowBeta],
      ];

      for (const [key, labelText] of optionDefs) {
        const row = document.createElement("label");
        row.className = "spicetify-output-option-row";

        const textSpan = document.createElement("span");
        textSpan.textContent = labelText;

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "spicetify-output-option-checkbox";
        checkbox.checked = !!config[key];
        checkbox.addEventListener("change", (e) => {
          e.stopPropagation();
          updateConfigKey(key, checkbox.checked);
        });

        row.appendChild(textSpan);
        row.appendChild(checkbox);
        drawer.appendChild(row);
      }

      const shortcutRow = document.createElement("div");
      shortcutRow.className = "spicetify-output-shortcut-row";

      const shortcutLabel = document.createElement("span");
      shortcutLabel.textContent = strings.shortcutLabel;

      const shortcutControls = document.createElement("div");
      shortcutControls.className = "spicetify-output-shortcut-controls";

      const shortcutBtn = document.createElement("button");
      shortcutBtn.type = "button";
      shortcutBtn.className = `spicetify-output-shortcut-btn${
        state.recordingShortcut ? " is-recording" : ""
      }`;
      shortcutBtn.textContent = state.recordingShortcut
        ? strings.shortcutRecording
        : config.exclusiveShortcut || strings.shortcutNone;
      shortcutBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.recordingShortcut = !state.recordingShortcut;
        renderAllMounted();
      });
      shortcutControls.appendChild(shortcutBtn);

      if (config.exclusiveShortcut && !state.recordingShortcut) {
        const clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.className = "spicetify-output-shortcut-clear";
        clearBtn.title = strings.shortcutClear;
        clearBtn.setAttribute("aria-label", strings.shortcutClear);
        clearBtn.textContent = "×";
        clearBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          state.recordingShortcut = false;
          updateConfigKey("exclusiveShortcut", "");
        });
        shortcutControls.appendChild(clearBtn);
      }

      shortcutRow.appendChild(shortcutLabel);
      shortcutRow.appendChild(shortcutControls);
      drawer.appendChild(shortcutRow);

      const settingsLink = document.createElement("button");
      settingsLink.type = "button";
      settingsLink.className = "spicetify-output-settings-link";
      const linkText = document.createElement("span");
      linkText.textContent = strings.openSpotifySettings;
      const linkIcon = document.createElement("span");
      linkIcon.innerHTML = ICONS.arrowRight;
      settingsLink.appendChild(linkText);
      settingsLink.appendChild(linkIcon);
      settingsLink.addEventListener("click", (e) => {
        e.stopPropagation();
        state.optionsOpen = false;
        renderAllMounted();
        openOutputSettings();
      });
      drawer.appendChild(settingsLink);

      return drawer;
    }

    function renderSection(section) {
      const latestDevices = api.audioDevices?.();
      if (Array.isArray(latestDevices)) {
        state.rawDevices = latestDevices;
      }

      const strings = getCustomStrings();
      const devices = buildDeviceItems();
      const outputLabel = t(
        "web-player.settings.desktop.advanced.output-device-section-label",
        "Output"
      );
      const betaLabel = t("web-player.beta-tag.label", "Beta");
      const exclusiveTitle = t(
        "web-player.settings.audio-output.exclusive-mode.title",
        "Exclusive mode"
      );
      const isDefaultSelected = state.selectedId === DEFAULT_ID;
      const showExclusiveRow =
        config.showExclusiveMode &&
        (config.alwaysShowExclusiveMode || !isDefaultSelected);

      section.innerHTML = "";

      // 1) Header
      const header = document.createElement("div");
      header.className = "spicetify-output-header";

      const titleGroup = document.createElement("div");
      titleGroup.className = "spicetify-output-title-group";

      const title = document.createElement("h2");
      title.className = "spicetify-output-title";
      title.textContent = outputLabel;
      titleGroup.appendChild(title);

      if (config.showBetaBadge) {
        const beta = document.createElement("span");
        beta.className = "spicetify-output-beta";
        beta.textContent = betaLabel;
        titleGroup.appendChild(beta);
      }
      header.appendChild(titleGroup);

      const actions = document.createElement("div");
      actions.className = "spicetify-output-header-actions";

      const optBtn = document.createElement("button");
      optBtn.type = "button";
      optBtn.className = `spicetify-output-icon-btn${state.optionsOpen ? " is-open" : ""}`;
      optBtn.title = strings.optionsTooltip;
      optBtn.setAttribute("aria-label", strings.optionsTooltip);
      optBtn.setAttribute("aria-expanded", String(state.optionsOpen));
      optBtn.innerHTML = ICONS.sliders;
      optBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.optionsOpen = !state.optionsOpen;
        if (!state.optionsOpen) {
          state.recordingShortcut = false;
        }
        renderAllMounted();
      });
      actions.appendChild(optBtn);
      header.appendChild(actions);

      section.appendChild(header);

      // 2) Optional Inline Settings Drawer
      if (state.optionsOpen) {
        section.appendChild(renderOptionsDrawer(strings));
      }

      // 3) Device List + Exclusive Mode Card
      const card = document.createElement("div");
      card.className = "spicetify-output-card";

      const list = document.createElement("ul");
      list.className = "spicetify-output-list";
      list.setAttribute("role", "radiogroup");
      list.setAttribute("aria-label", outputLabel);

      for (const item of devices) {
        const isActive = item.id === state.selectedId;
        const { primary, secondary } = parseDeviceLabel(
          item.rawName,
          item.isDefault,
          config.splitDeviceName
        );

        const li = document.createElement("li");
        li.className = "spicetify-output-list-item";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `spicetify-output-item${isActive ? " is-active" : ""}`;
        btn.dataset.deviceId = item.id;
        btn.dataset.active = String(isActive);
        btn.dataset.default = String(item.isDefault);
        btn.setAttribute("role", "radio");
        btn.setAttribute("aria-checked", String(isActive));
        btn.disabled = !item.present;
        btn.title = item.rawName;

        const iconSpan = document.createElement("span");
        iconSpan.className = "spicetify-output-icon";
        iconSpan.innerHTML = pickIconSvg(item.rawName, item.isDefault);

        const labelsSpan = document.createElement("span");
        labelsSpan.className = "spicetify-output-labels";

        const nameSpan = document.createElement("span");
        nameSpan.className = "spicetify-output-name";
        nameSpan.textContent = primary;
        labelsSpan.appendChild(nameSpan);

        if (secondary) {
          const detailSpan = document.createElement("span");
          detailSpan.className = "spicetify-output-detail";
          detailSpan.textContent = secondary;
          labelsSpan.appendChild(detailSpan);
        }

        const checkSpan = document.createElement("span");
        checkSpan.className = "spicetify-output-check";
        checkSpan.innerHTML = ICONS.check;

        btn.appendChild(iconSpan);
        btn.appendChild(labelsSpan);
        btn.appendChild(checkSpan);

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          handleSelectDevice(item.id);
        });

        li.appendChild(btn);
        list.appendChild(li);
      }

      card.appendChild(list);

      if (showExclusiveRow) {
        const divider = document.createElement("div");
        divider.className = "spicetify-output-divider";
        card.appendChild(divider);

        const exRow = document.createElement("div");
        exRow.className = `spicetify-output-exclusive${isDefaultSelected ? " is-disabled" : ""}`;
        exRow.dataset.exclusive = String(state.exclusiveEnabled);
        if (config.exclusiveShortcut) {
          exRow.title = `${exclusiveTitle} (${config.exclusiveShortcut})`;
        }

        const exText = document.createElement("div");
        exText.className = "spicetify-output-exclusive-text";

        const exTitle = document.createElement("span");
        exTitle.className = "spicetify-output-exclusive-title";
        exTitle.textContent = exclusiveTitle;
        exText.appendChild(exTitle);

        if (isDefaultSelected) {
          const exHint = document.createElement("span");
          exHint.className = "spicetify-output-exclusive-hint";
          exHint.textContent = strings.exclusiveHint;
          exText.appendChild(exHint);
        }

        const exSwitch = document.createElement("button");
        exSwitch.type = "button";
        exSwitch.role = "switch";
        exSwitch.setAttribute(
          "aria-checked",
          String(state.exclusiveEnabled && !isDefaultSelected)
        );
        exSwitch.setAttribute("aria-label", exclusiveTitle);
        exSwitch.disabled = isDefaultSelected;
        exSwitch.className = `spicetify-output-switch${
          state.exclusiveEnabled && !isDefaultSelected ? " is-checked" : ""
        }`;

        const thumb = document.createElement("span");
        thumb.className = "spicetify-output-switch-thumb";
        exSwitch.appendChild(thumb);

        exRow.appendChild(exText);
        exRow.appendChild(exSwitch);

        exRow.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!isDefaultSelected) {
            handleToggleExclusive();
          }
        });

        card.appendChild(exRow);

        const showEqualizerRow =
          eqSupported &&
          config.showEqualizerToggle &&
          state.exclusiveEnabled &&
          !isDefaultSelected;

        if (showEqualizerRow) {
          const eqDivider = document.createElement("div");
          eqDivider.className = "spicetify-output-divider is-subtle";
          card.appendChild(eqDivider);

          const eqTitleText = t("equalizer.equalizer", "Equalizer");
          const eqRow = document.createElement("div");
          eqRow.className = "spicetify-output-exclusive spicetify-output-subrow";
          eqRow.dataset.equalizer = String(state.equalizerEnabled);

          const eqText = document.createElement("div");
          eqText.className = "spicetify-output-exclusive-text";

          const eqTitle = document.createElement("span");
          eqTitle.className = "spicetify-output-exclusive-title";
          eqTitle.textContent = eqTitleText;
          eqText.appendChild(eqTitle);

          const eqHint = document.createElement("span");
          eqHint.className = `spicetify-output-exclusive-hint${
            state.equalizerEnabled ? " is-warning" : ""
          }`;
          eqHint.textContent = state.equalizerEnabled ? strings.eqHintOn : strings.eqHintOff;
          eqText.appendChild(eqHint);

          const eqSwitch = document.createElement("button");
          eqSwitch.type = "button";
          eqSwitch.role = "switch";
          eqSwitch.setAttribute("aria-checked", String(state.equalizerEnabled));
          eqSwitch.setAttribute("aria-label", eqTitleText);
          eqSwitch.className = `spicetify-output-switch${
            state.equalizerEnabled ? " is-checked" : ""
          }`;

          const eqThumb = document.createElement("span");
          eqThumb.className = "spicetify-output-switch-thumb";
          eqSwitch.appendChild(eqThumb);

          eqRow.appendChild(eqText);
          eqRow.appendChild(eqSwitch);

          eqRow.addEventListener("click", (e) => {
            e.stopPropagation();
            handleToggleEqualizer();
          });

          card.appendChild(eqRow);
        }
      }

      section.appendChild(card);
    }

    function findConnectPanelBodies() {
      const anchors = document.querySelectorAll(
        '[aria-labelledby="listrow-title-device-picker-header"], #listrow-title-device-picker-header'
      );
      const bodies = new Set();
      for (const anchor of anchors) {
        const currentDeviceCard = anchor.closest('[role="group"][data-bottom-row]');
        const topGroup = currentDeviceCard?.parentElement;
        const panelBodyGroup = topGroup?.parentElement;
        if (panelBodyGroup) {
          bodies.add(panelBodyGroup);
        }
      }
      return Array.from(bodies);
    }

    function mountIfNeeded() {
      const bodies = findConnectPanelBodies();
      for (const body of bodies) {
        body.classList.add("sp-connect-panel-body");
        let section = body.querySelector(":scope > #spicetify-connect-output");
        if (!section) {
          section = createSectionElement();
          body.appendChild(section);
          renderSection(section);
        }
      }
    }

    function renderAllMounted() {
      const sections = document.querySelectorAll("#spicetify-connect-output");
      for (const section of sections) {
        renderSection(section);
      }
    }

    function onKeyDown(e) {
      if (state.recordingShortcut) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Escape") {
          state.recordingShortcut = false;
          renderAllMounted();
          return;
        }
        const combo = eventToShortcut(e);
        if (!combo) return;
        state.recordingShortcut = false;
        updateConfigKey("exclusiveShortcut", combo);
        return;
      }

      if (!config.exclusiveShortcut || isEditableTarget(e.target)) return;
      if (matchesShortcut(e, config.exclusiveShortcut)) {
        e.preventDefault();
        e.stopPropagation();
        handleToggleExclusive(true);
      }
    }

    window.addEventListener("keydown", onKeyDown, true);

    mountIfNeeded();

    let scheduled = false;
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        mountIfNeeded();
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    window.__spicetifyConnectOutputCleanup = () => {
      window.removeEventListener("keydown", onKeyDown, true);
      observer.disconnect();
      unsubscribers.forEach((u) => {
        try {
          u();
        } catch {}
      });
      document.querySelectorAll("#spicetify-connect-output").forEach((el) => el.remove());
      document.body.classList.remove("sp-hide-connect-troubleshooting");
    };
  }

  init();
})();
