# Monitor Profile Select for Display Fusion

A Stream Deck plugin that loads a saved Display Fusion monitor profile when you press a key.

This is an independent plugin by Montani Semper Liberi Studios. It is not affiliated with or endorsed by Binary Fortress Software. Display Fusion is a trademark of Binary Fortress Software.

## Features

- Lists saved DisplayFusion monitor profiles in the property inspector
- Loads the selected profile with DisplayFusion's documented command-line tool
- Uses the selected profile name as the default key title, with an optional per-key override
- Shows a Stream Deck alert when DisplayFusion is missing, no profiles exist, or a load fails; the default key title also reflects the error when no custom title is set
- Works in Multi-Actions
- Windows only

## Requirements

- Windows 10 or later
- DisplayFusion with at least one saved monitor profile
- Stream Deck 7.1 or later
- Node.js 24 or later, for development builds

## How profile loading works

DisplayFusion documents one external command for this job:

```text
DisplayFusionCommand.exe -monitorloadprofile "profile name"
```

The plugin runs that command with the profile chosen in the property inspector. It does not invent extra command-line switches.

DisplayFusion does **not** document a command-line switch that lists monitor profiles. The documented listing API is `BFS.DisplayFusion.GetMonitorProfiles()` from DisplayFusion's scripting surface. Binary Fortress has said the scripting DLL can be used from external .NET applications, but there is no public sample for calling it from a Stream Deck plugin. The plugin therefore:

1. Tries `DisplayFusionScripting.dll` and `GetMonitorProfiles()`.
2. If that returns no names, reads profile display names from the current-user registry keys that Binary Fortress support has identified for saved monitor profiles.

Loading still uses only the documented `-monitorloadprofile` command.

## Installation

1. Build the plugin, or use a packaged `.streamDeckPlugin` file.
2. Double-click the `.streamDeckPlugin` file to install it.
3. In Stream Deck, open **Monitor Profile Select for Display Fusion → Load Monitor Profile**.
4. Drag the action onto a key.
5. Pick a saved profile in the property inspector.
6. Press the key to load that profile.

To rename a key, select it in Stream Deck and enter your label in the built-in **Title** field. This changes only the label, not the profile the key loads. Clear **Title** to show the automatic profile name again.

## Development

```bash
npm install
npm test
npm run build
npm run pack
```

`npm run pack` writes a `.streamDeckPlugin` file to `dist/`.

To test on a Windows machine with Stream Deck installed:

```bash
npm run build
npm run link
```

If linking fails, copy `com.jamesplourde.displayfusion.sdPlugin` to `%appdata%\Elgato\StreamDeck\Plugins\` and restart Stream Deck.

## Default install locations

The plugin looks for `DisplayFusionCommand.exe` in:

- The uninstall registry `InstallLocation`, when present
- `C:\Program Files\DisplayFusion\`
- `C:\Program Files (x86)\DisplayFusion\`

You can override the command path in the property inspector.

## Marketplace

The Marketplace product name is **Monitor Profile Select for Display Fusion**. The Marketplace author is **Montani Semper Liberi Studios**. The plugin package includes the icons and manifest fields Stream Deck expects. Marketplace listing still needs a Maker Console submission and final gallery media. Draft listing images are in `marketplace/`.

## License

MIT
