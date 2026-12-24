import streamDeck, { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

/**
 * Default path to DisplayFusionCommand.exe (Steam / standard install).
 * Users can override this in the action settings.
 */
const DEFAULT_DF_COMMAND = "C:\\Program Files (x86)\\DisplayFusion\\DisplayFusionCommand.exe";

type Settings = {
  profileName?: string;
  commandPath?: string;
};

@action({ UUID: "com.jamesplourde.displayfusion.loadprofile" })
export class LoadMonitorProfile extends SingletonAction<Settings> {
  override async onWillAppear(ev: WillAppearEvent<Settings>): Promise<void> {
    await this.updateTitle(ev);
  }

  override async onKeyDown(ev: KeyDownEvent<Settings>): Promise<void> {
    const settings = ev.payload.settings;
    const profileName = settings.profileName?.trim();
    const commandPath = settings.commandPath?.trim() || DEFAULT_DF_COMMAND;

    if (!profileName) {
      await ev.action.setTitle("No Profile");
      await ev.action.showAlert();
      return;
    }

    try {
      await ev.action.setTitle("Loading...");
      await execFileAsync(commandPath, ["-monitorloadprofile", profileName], {
        windowsHide: true,
        timeout: 15000
      });

      await ev.action.setTitle(profileName);
      await ev.action.showOk();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      streamDeck.logger.error(`Failed to load profile "${profileName}": ${message}`);
      await ev.action.setTitle("Error");
      await ev.action.showAlert();
    }
  }

  private async updateTitle(ev: WillAppearEvent<Settings>): Promise<void> {
    const profileName = ev.payload.settings.profileName?.trim();
    await ev.action.setTitle(profileName || "Set Profile");
  }
}
