# DisplayFusion Stream Deck Plugin

A polished Stream Deck plugin that lets you switch **DisplayFusion Monitor Profiles** with a single button press.

## Features

- One-button loading of any DisplayFusion Monitor Profile
- Property inspector to set the profile name and optional custom path to `DisplayFusionCommand.exe`
- Visual feedback on the key (loading state, success checkmark, or error alert)
- Title updates to show the active profile name
- Works with Multi-Actions
- Windows-only (DisplayFusion requirement)
- Custom icon inspired by the DisplayFusion "df" logo with Stream Deck styling

## Requirements

- DisplayFusion Pro (Steam or direct)
- Elgato Stream Deck software 7.1 or later
- Node.js 24+ (for development/building)
- The `@elgato/cli` package (installed via npm) for local linking

## Installation (Production)

1. Build the plugin (see Development below) or download a pre-built `.streamDeckPlugin` file.
2. Double-click the `.streamDeckPlugin` file to install it into Stream Deck.
3. In the Stream Deck app, find **DisplayFusion Profiles → Load Monitor Profile**.
4. Drag it onto a key.
5. In the property inspector, enter the exact name of a Monitor Profile you created in DisplayFusion.
6. (Optional) Override the path to `DisplayFusionCommand.exe` if your install location differs from the default.

## Local Development & Testing on Your Stream Deck

Follow these steps to build and test the plugin locally on your machine:

```bash
# 1. Clone the repository
git clone https://github.com/jamesplourde-ops/displayfusion-streamdeck-plugin.git
cd displayfusion-streamdeck-plugin

# 2. Install dependencies
npm install

# 3. Build the plugin (compiles TypeScript into the .sdPlugin folder)
npm run build

# 4. Link the plugin for live development (requires Stream Deck software running)
npm run link

# 5. Restart Stream Deck if the plugin does not appear immediately
#    You can also use:
npm run watch   # rebuilds and restarts the plugin automatically on file changes
```

After linking:
1. Open the Stream Deck software.
2. Look for the **DisplayFusion** category (or search for "Load Monitor Profile").
3. Drag the action onto a key.
4. Configure the Monitor Profile name in the property inspector.
5. Press the key to test switching profiles.

**Manual alternative** (if `npm run link` fails):
- Copy the entire `com.jamesplourde.displayfusion.sdPlugin` folder to:
  `%appdata%\Elgato\StreamDeck\Plugins\`
- Restart the Stream Deck application.

## Default Command Path

`C:\Program Files (x86)\DisplayFusion\DisplayFusionCommand.exe`

## How It Works

The plugin shells out to DisplayFusion's official command-line tool:

```
DisplayFusionCommand.exe -monitorloadprofile "Your Profile Name"
```

This is the same mechanism used by shortcuts, startup scripts, and other automation tools.

## Marketplace

A complete Marketplace submission kit (icons, thumbnail, gallery images, product description, and packaging steps) is available in the conversation assets. See `SUBMISSION.md` for ready-to-copy listing text and instructions.

## License

MIT
