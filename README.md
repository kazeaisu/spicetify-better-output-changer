# Spicetify Better Output Changer

[**English**](./README.md) | [**日本語**](./README.ja.md)

A [Spicetify](https://spicetify.app/) extension that embeds Spotify Desktop's native **Audio Output (Beta)** selector and **Exclusive Mode** toggle directly inside the **Connect** side panel. 100% Vibe-coded by Gemini 4 Carbon. No human code.

Stop digging through `Settings → Audio Output` every time you switch between headphones, speakers, or an external USB DAC—or whenever you want to turn **Exclusive Mode** on for bit-perfect lossless playback and back off for Discord, calls, or YouTube. Everything is now **one click away** in the Connect panel.

![Preview](./assets/preview.png)

## Highlights

- **Instant 1-Click Exclusive Mode Toggle**: Bit-perfect **Exclusive Mode** locks your DAC/audio device away from other apps, so you frequently need to flip it ON for focused lossless listening and OFF when switching back to calls, games, or browser audio. With Better Output Changer, the **Enable exclusive mode** switch lives right in the Connect panel—no more opening Settings just to unmute the rest of your PC.
- **Equalizer Toggle for Bit-Perfect Playback**: When **Exclusive Mode** is turned ON, an **Equalizer** toggle automatically appears right below it so you can easily disable Spotify's EQ for pure bit-perfect output.
- **Customizable Keyboard Shortcut**: Toggle Exclusive Mode from anywhere inside Spotify with `Ctrl+Shift+E` by default (rebindable or clearable directly from the sliders options drawer).
- **1-Click Output Device Switching**: Lists `System default` and every connected local audio endpoint directly under `This computer` inside the Connect panel—replacing Settings' multi-click dropdown.
- **Replaces Empty Troubleshooting Clutter**: Automatically hides the redundant *"No other devices found"* troubleshooting tips when no remote Spotify Connect devices are active, while seamlessly coexisting with remote devices whenever they appear on your network.
- **Smart Device Labels & Icons**: Automatically splits verbose Windows endpoint names (e.g. `Headphones (Realtek(R) Audio)`) into clean two-line title/subtitle labels and assigns matching icons (headphones, speakers, monitors/HDMI, or system default).
- **In-UI Options Drawer**: Click the sliders icon in the `Output` header to customize display preferences on the fly—no code editing required (ideal for Spicetify Marketplace users).
- **Theme-Aware Styling**: Adapts automatically to your active Spicetify / Marketplace theme accent color using modern CSS variables (`color-mix`), and exposes clean `--sp-output-*` custom properties for custom CSS tweaks.
- **Real-Time Sync**: Listens to Spotify's internal device hot-plug and setting change events so plugging/unplugging USB DACs or Bluetooth headphones updates the panel immediately.

## Requirements

- **Spotify Desktop** on **Windows** or **macOS** (versions supporting native *Settings → Output (Beta)* / `ExclusiveModeAPI`).
  > *Note: Spotify's native desktop audio output API is not available on Linux.*
- **Spicetify CLI** `v2.38.0` or newer.

## Installation

### Option 1: Spicetify Marketplace (Recommended)

1. Open **Marketplace** inside Spotify.
2. Go to the **Extensions** tab and search for **Spicetify Better Output Changer**.
3. Click **Install** and reload Spotify when prompted.

### Option 2: Manual Installation (CLI)

#### Windows (PowerShell)

Clone this repository and run the included installer script:

```powershell
git clone https://github.com/kazeaisu/spicetify-better-output-changer.git
cd spicetify-better-output-changer
.\scripts\install.ps1
```

Or copy `connectOutput.js` manually into `%APPDATA%\spicetify\Extensions\` and run:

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

### Uninstallation

- **Marketplace**: Click the trash/uninstall button on **Spicetify Better Output Changer** in Spicetify Marketplace.
- **CLI**:
  ```bash
  spicetify config extensions connectOutput.js-
  spicetify apply
  ```
  (or run `.\scripts\uninstall.ps1` on Windows / `./scripts/uninstall.sh` on macOS).

## In-App Display Options

Click the **sliders button** on the right side of the `Output` heading inside the Connect panel to toggle any of the following (saved in `localStorage`):

| Option | Default | Description |
| :--- | :---: | :--- |
| **Hide "No other devices found" section** | `On` | Hides the empty-state troubleshooting instructions when no remote Connect devices are found. |
| **Split device name into two lines** | `On` | Splits names like `Headphones (USB DAC)` into a primary title and secondary subtitle. |
| **Show Exclusive mode toggle** | `On` | Shows the Exclusive mode switch at the bottom of the Output card. |
| **Keep Exclusive mode visible on System default** | `On` | Keeps the Exclusive mode row visible (in a disabled state) when `System default` is active to prevent layout shift. |
| **Show Equalizer toggle in Exclusive mode** | `On` | Displays an Equalizer toggle right below Exclusive mode when Exclusive mode is enabled. |
| **Show disconnected devices** | `Off` | Displays previously remembered devices that are currently unplugged (`present: false`). |
| **Show Beta badge** | `Off` | Shows Spotify's `Beta` badge next to the `Output` heading. |
| **Exclusive mode shortcut** | `Ctrl+Shift+E` | Keyboard shortcut to toggle Exclusive mode anywhere inside Spotify. Click to record a new combo or `×` to disable. |

## Custom CSS Styling

All UI elements expose stable class names and CSS custom properties on `.spicetify-output-section`. You can override them in `user.css` or Spicetify Marketplace's **Custom CSS** editor:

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

## License

Released under the [MIT License](./LICENSE).
