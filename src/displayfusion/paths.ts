import path from "node:path";

export const DISPLAYFUSION_COMMAND = "DisplayFusionCommand.exe";
export const DISPLAYFUSION_SCRIPTING_DLL = "DisplayFusionScripting.dll";
export const DISPLAYFUSION_PROCESS = "DisplayFusion.exe";

/** Documented default folders from DisplayFusion's command-line help. */
export function defaultInstallDirectories(env: NodeJS.ProcessEnv = process.env): string[] {
	const dirs = [
		env.ProgramFiles ? path.win32.join(env.ProgramFiles, "DisplayFusion") : "C:\\Program Files\\DisplayFusion",
		env["ProgramFiles(x86)"]
			? path.win32.join(env["ProgramFiles(x86)"], "DisplayFusion")
			: "C:\\Program Files (x86)\\DisplayFusion"
	];

	return [...new Set(dirs)];
}

export function commandPathFromInstallDir(installDir: string): string {
	return path.win32.join(installDir.replace(/[\\/]+$/, ""), DISPLAYFUSION_COMMAND);
}

export function scriptingDllPathFromInstallDir(installDir: string): string {
	return path.win32.join(installDir.replace(/[\\/]+$/, ""), DISPLAYFUSION_SCRIPTING_DLL);
}

export function installDirFromCommandPath(commandPath: string): string {
	return path.win32.dirname(commandPath);
}

export function isDisplayFusionCommandPath(commandPath: string): boolean {
	return path.win32.basename(commandPath).toLowerCase() === DISPLAYFUSION_COMMAND.toLowerCase();
}
