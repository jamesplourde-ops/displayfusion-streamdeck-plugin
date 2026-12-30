import { access } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";

import { defaultExec, type ExecFn } from "./exec";
import { parseProfileNamesFromJson, uniqueSortedNames } from "./parse-profiles";
import {
	commandPathFromInstallDir,
	defaultInstallDirectories,
	installDirFromCommandPath,
	isDisplayFusionCommandPath,
	scriptingDllPathFromInstallDir
} from "./paths";
import {
	DISCOVER_INSTALL_DIRS,
	IS_DISPLAYFUSION_RUNNING,
	LIST_PROFILES_FROM_REGISTRY,
	LIST_PROFILES_FROM_SCRIPTING_DLL
} from "./powershell";

export type DisplayFusionInstall = {
	installDir: string;
	commandPath: string;
	scriptingDllPath: string;
};

export type ProfileListResult = {
	profiles: string[];
	source: "scripting-dll" | "registry" | "none";
	warning?: string;
};

export type DisplayFusionClientOptions = {
	exec?: ExecFn;
	platform?: NodeJS.Platform;
	env?: NodeJS.ProcessEnv;
	fileExists?: (filePath: string) => Promise<boolean>;
};

export class DisplayFusionError extends Error {
	readonly code:
		| "unsupported-platform"
		| "not-installed"
		| "invalid-command-path"
		| "no-profiles"
		| "profile-missing"
		| "load-failed";

	constructor(code: DisplayFusionError["code"], message: string) {
		super(message);
		this.name = "DisplayFusionError";
		this.code = code;
	}
}

async function defaultFileExists(filePath: string): Promise<boolean> {
	try {
		await access(filePath, constants.F_OK);
		return true;
	} catch {
		return false;
	}
}

export class DisplayFusionClient {
	private readonly exec: ExecFn;
	private readonly platform: NodeJS.Platform;
	private readonly env: NodeJS.ProcessEnv;
	private readonly fileExists: (filePath: string) => Promise<boolean>;

	constructor(options: DisplayFusionClientOptions = {}) {
		this.exec = options.exec ?? defaultExec;
		this.platform = options.platform ?? process.platform;
		this.env = options.env ?? process.env;
		this.fileExists = options.fileExists ?? defaultFileExists;
	}

	async discover(commandPathOverride?: string): Promise<DisplayFusionInstall> {
		this.assertWindows();

		const override = commandPathOverride?.trim();
		if (override) {
			if (!isDisplayFusionCommandPath(override)) {
				throw new DisplayFusionError(
					"invalid-command-path",
					"The command path must point to DisplayFusionCommand.exe."
				);
			}

			if (!(await this.fileExists(override))) {
				throw new DisplayFusionError(
					"not-installed",
					`DisplayFusionCommand.exe was not found at ${override}.`
				);
			}

			const installDir = installDirFromCommandPath(override);
			return {
				installDir,
				commandPath: override,
				scriptingDllPath: scriptingDllPathFromInstallDir(installDir)
			};
		}

		const candidates = uniqueSortedNames([
			...(await this.discoverInstallDirsFromRegistry()),
			...defaultInstallDirectories(this.env)
		]);

		for (const installDir of candidates) {
			const commandPath = commandPathFromInstallDir(installDir);
			if (await this.fileExists(commandPath)) {
				return {
					installDir,
					commandPath,
					scriptingDllPath: scriptingDllPathFromInstallDir(installDir)
				};
			}
		}

		throw new DisplayFusionError(
			"not-installed",
			"DisplayFusion was not found. Install DisplayFusion, then reopen this action."
		);
	}

	async isRunning(): Promise<boolean> {
		if (this.platform !== "win32") {
			return false;
		}

		try {
			const result = await this.runPowerShell(IS_DISPLAYFUSION_RUNNING, 8000);
			return result.stdout.trim().toLowerCase() === "true";
		} catch {
			return false;
		}
	}

	async listProfiles(install: DisplayFusionInstall): Promise<ProfileListResult> {
		this.assertWindows();

		const fromApi = await this.listProfilesFromScriptingDll(install.scriptingDllPath);
		if (fromApi.length > 0) {
			return { profiles: fromApi, source: "scripting-dll" };
		}

		const fromRegistry = await this.listProfilesFromRegistry();
		if (fromRegistry.length > 0) {
			return {
				profiles: fromRegistry,
				source: "registry",
				warning:
					fromApi.length === 0
						? "Profiles were read from the DisplayFusion registry store because the documented scripting API did not return a list."
						: undefined
			};
		}

		return {
			profiles: [],
			source: "none",
			warning: "No saved DisplayFusion monitor profiles were found."
		};
	}

	async loadProfile(commandPath: string, profileName: string): Promise<void> {
		this.assertWindows();

		const name = profileName.trim();
		if (!name) {
			throw new DisplayFusionError("profile-missing", "Select a monitor profile first.");
		}

		if (!(await this.fileExists(commandPath))) {
			throw new DisplayFusionError(
				"not-installed",
				`DisplayFusionCommand.exe was not found at ${commandPath}.`
			);
		}

		// Documented command-line switch: DisplayFusionCommand.exe -monitorloadprofile "profile name"
		const result = await this.exec(commandPath, ["-monitorloadprofile", name], {
			timeoutMs: 20000,
			windowsHide: true
		});

		if (result.code !== 0) {
			const detail = result.stderr.trim() || result.stdout.trim() || `exit code ${result.code}`;
			throw new DisplayFusionError("load-failed", `DisplayFusion could not load "${name}": ${detail}`);
		}
	}

	private assertWindows(): void {
		if (this.platform !== "win32") {
			throw new DisplayFusionError(
				"unsupported-platform",
				"DisplayFusion integration is available on Windows only."
			);
		}
	}

	private async discoverInstallDirsFromRegistry(): Promise<string[]> {
		try {
			const result = await this.runPowerShell(DISCOVER_INSTALL_DIRS, 10000);
			if (result.code !== 0 || !result.stdout.trim()) {
				return [];
			}

			return parseProfileNamesFromJson(result.stdout).map((dir) => dir.replace(/[\\/]+$/, ""));
		} catch {
			return [];
		}
	}

	private async listProfilesFromScriptingDll(dllPath: string): Promise<string[]> {
		if (!(await this.fileExists(dllPath))) {
			return [];
		}

		try {
			const result = await this.runPowerShell(LIST_PROFILES_FROM_SCRIPTING_DLL(dllPath), 12000);
			if (result.code !== 0) {
				return [];
			}

			return parseProfileNamesFromJson(result.stdout);
		} catch {
			return [];
		}
	}

	private async listProfilesFromRegistry(): Promise<string[]> {
		try {
			const result = await this.runPowerShell(LIST_PROFILES_FROM_REGISTRY, 10000);
			if (result.code !== 0 || !result.stdout.trim()) {
				return [];
			}

			return parseProfileNamesFromJson(result.stdout);
		} catch {
			return [];
		}
	}

	private runPowerShell(script: string, timeoutMs: number) {
		const powershell = path.win32.join(
			this.env.SystemRoot ?? "C:\\Windows",
			"System32",
			"WindowsPowerShell",
			"v1.0",
			"powershell.exe"
		);

		return this.exec(
			powershell,
			["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script],
			{ timeoutMs, windowsHide: true }
		);
	}
}
