import streamDeck, {
	action,
	type Action,
	type DidReceiveSettingsEvent,
	type KeyDownEvent,
	type PropertyInspectorDidAppearEvent,
	type SendToPluginEvent,
	SingletonAction,
	type WillAppearEvent
} from "@elgato/streamdeck";

import { DisplayFusionClient, DisplayFusionError } from "../displayfusion/client";
import { statusForSelection, titleForStatus, type KeyStatus } from "../displayfusion/status";

export type LoadMonitorProfileSettings = {
	profileName?: string;
	commandPath?: string;
};

type ProfileDataSourcePayload = {
	event?: string;
	isRefresh?: boolean;
};

@action({ UUID: "com.jamesplourde.displayfusion.loadprofile" })
export class LoadMonitorProfile extends SingletonAction<LoadMonitorProfileSettings> {
	private readonly displayFusion: DisplayFusionClient;

	constructor(displayFusion = new DisplayFusionClient()) {
		super();
		this.displayFusion = displayFusion;
	}

	override async onWillAppear(ev: WillAppearEvent<LoadMonitorProfileSettings>): Promise<void> {
		await this.refreshTitle(ev.action, ev.payload.settings);
	}

	override async onDidReceiveSettings(ev: DidReceiveSettingsEvent<LoadMonitorProfileSettings>): Promise<void> {
		await this.refreshTitle(ev.action, ev.payload.settings);
	}

	override async onPropertyInspectorDidAppear(
		ev: PropertyInspectorDidAppearEvent<LoadMonitorProfileSettings>
	): Promise<void> {
		await this.sendProfilesToPropertyInspector(ev.action, await ev.action.getSettings());
	}

	override async onSendToPlugin(ev: SendToPluginEvent<ProfileDataSourcePayload, LoadMonitorProfileSettings>): Promise<void> {
		if (ev.payload?.event !== "getProfiles") {
			return;
		}

		await this.sendProfilesToPropertyInspector(ev.action, await ev.action.getSettings());
	}

	override async onKeyDown(ev: KeyDownEvent<LoadMonitorProfileSettings>): Promise<void> {
		const settings = ev.payload.settings;
		const profileName = settings.profileName?.trim();

		if (!profileName) {
			await this.showFailure(ev.action, { kind: "unset" }, "Set Profile");
			return;
		}

		await this.setTitle(ev.action, "Loading...");

		try {
			const install = await this.displayFusion.discover(settings.commandPath);
			const listed = await this.displayFusion.listProfiles(install);

			if (listed.profiles.length === 0) {
				await this.showFailure(ev.action, { kind: "no-profiles" });
				return;
			}

			const match = listed.profiles.find(
				(name) => name.localeCompare(profileName, "en", { sensitivity: "accent" }) === 0
			);
			if (!match) {
				throw new DisplayFusionError(
					"profile-missing",
					`Monitor profile "${profileName}" is no longer saved in DisplayFusion.`
				);
			}

			await this.displayFusion.loadProfile(install.commandPath, match);
			await this.setTitle(ev.action, match);
			await this.showOk(ev.action);
		} catch (error) {
			const status = this.statusFromError(error, profileName);
			const message = error instanceof Error ? error.message : String(error);
			streamDeck.logger.error(`Failed to load monitor profile "${profileName}": ${message}`);
			await this.showFailure(ev.action, status);
		}
	}

	private async refreshTitle(
		actionRef: Action<LoadMonitorProfileSettings>,
		settings: LoadMonitorProfileSettings
	): Promise<void> {
		const selected = statusForSelection(settings.profileName);

		try {
			const install = await this.displayFusion.discover(settings.commandPath);
			const listed = await this.displayFusion.listProfiles(install);

			if (listed.profiles.length === 0) {
				await this.setTitle(actionRef, titleForStatus({ kind: "no-profiles" }));
				return;
			}

			if (selected.kind === "ready") {
				const stillPresent = listed.profiles.some(
					(name) => name.localeCompare(selected.profileName, "en", { sensitivity: "accent" }) === 0
				);
				await this.setTitle(
					actionRef,
					stillPresent ? selected.profileName : titleForStatus({ kind: "error" })
				);
				return;
			}

			await this.setTitle(actionRef, titleForStatus(selected));
		} catch (error) {
			await this.setTitle(actionRef, titleForStatus(this.statusFromError(error, settings.profileName)));
		}
	}

	private async sendProfilesToPropertyInspector(
		actionRef: { getSettings(): Promise<LoadMonitorProfileSettings> },
		settings: LoadMonitorProfileSettings
	): Promise<void> {
		let items: Array<{ label: string; value: string; disabled?: boolean }> = [];
		let status = "Select a saved DisplayFusion monitor profile.";
		let ok = true;

		try {
			const install = await this.displayFusion.discover(settings.commandPath);
			const listed = await this.displayFusion.listProfiles(install);
			const running = await this.displayFusion.isRunning();

			items = listed.profiles.map((name) => ({ label: name, value: name }));
			if (listed.profiles.length === 0) {
				ok = false;
				status = "No saved monitor profiles were found. Create one in DisplayFusion Monitor Configuration.";
			} else if (!running) {
				status = "DisplayFusion is installed. Start DisplayFusion before loading a profile.";
			} else if (listed.warning) {
				status = listed.warning;
			} else {
				status = `${listed.profiles.length} monitor profile${listed.profiles.length === 1 ? "" : "s"} found.`;
			}
		} catch (error) {
			ok = false;
			status = error instanceof Error ? error.message : String(error);
			streamDeck.logger.error(status);
		}

		await streamDeck.ui.sendToPropertyInspector({
			event: "getProfiles",
			items,
			status,
			ok
		});
	}

	private statusFromError(error: unknown, profileName?: string): KeyStatus {
		if (error instanceof DisplayFusionError) {
			if (error.code === "not-installed" || error.code === "unsupported-platform" || error.code === "invalid-command-path") {
				return { kind: "missing-df" };
			}
			if (error.code === "no-profiles") {
				return { kind: "no-profiles" };
			}
		}

		return profileName?.trim() ? { kind: "error" } : { kind: "unset" };
	}

	private async showFailure(
		actionRef: Action<LoadMonitorProfileSettings>,
		status: KeyStatus,
		titleOverride?: string
	): Promise<void> {
		await this.setTitle(actionRef, titleOverride ?? titleForStatus(status));
		await this.showAlert(actionRef);
	}

	private async setTitle(actionRef: Action<LoadMonitorProfileSettings>, title: string): Promise<void> {
		if (actionRef.isKey()) {
			await actionRef.setTitle(title);
		}
	}

	private async showAlert(actionRef: Action<LoadMonitorProfileSettings>): Promise<void> {
		if (actionRef.isKey()) {
			await actionRef.showAlert();
		}
	}

	private async showOk(actionRef: Action<LoadMonitorProfileSettings>): Promise<void> {
		if (actionRef.isKey()) {
			await actionRef.showOk();
		}
	}
}
