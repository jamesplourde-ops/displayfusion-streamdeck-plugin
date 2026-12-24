# DisplayFusion Stream Deck Plugin

A polished Stream Deck plugin that lets you switch **DisplayFusion Monitor Profiles** with a single button press.

## Features

- One-button loading of any DisplayFusion Monitor Profile
- Property inspector to set the profile name and optional custom path to `DisplayFusionCommand.exe`
- Visual feedback on the key (loading state, success checkmark, or error alert)
- Title updates to show the active profile name
- Works with Multi-Actions
- Windows-only (DisplayFusion requirement)

## Requirements

- DisplayFusion Pro (Steam or direct)
- Elgato Stream Deck software 7.1 or later
- Node.js 24+ (for development/building)

## Installation

1. Build the plugin (see Development below) or download a pre-built `.streamDeckPlugin` file.
2. Double-click the `.streamDeckPlugin` file to install it into Stream Deck.
3. In the Stream Deck app, find **DisplayFusion Profiles → Load Monitor Profile**.
4. Drag it onto a key.
5. In the property inspector, enter the exact name of a Monitor Profile you created in DisplayFusion.
6. (Optional) Override the path to `DisplayFusionCommand.exe` if your install location differs from the default.

## Default Command Path

`C:\Program Files (x86)\DisplayFusion\DisplayFusionCommand.exe`

## Development

```bash
npm install
npm run build
npm run link   # links the plugin for live development
npm run watch  # rebuilds and restarts on changes
```

## How It Works

The plugin shells out to DisplayFusion's official command-line tool:

```
DisplayFusionCommand.exe -monitorloadprofile "Your Profile Name"
```

This is the same mechanism used by shortcuts, startup scripts, and other automation tools.

## License

MIT
