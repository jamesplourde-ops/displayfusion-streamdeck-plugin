import { describe, expect, it, vi } from "vitest";

import { DisplayFusionClient, DisplayFusionError } from "../src/displayfusion/client";
import type { ExecFn } from "../src/displayfusion/exec";

function windowsClient(exec: ExecFn, files: Set<string>) {
	return new DisplayFusionClient({
		platform: "win32",
		env: {
			ProgramFiles: "C:\\Program Files",
			"ProgramFiles(x86)": "C:\\Program Files (x86)",
			SystemRoot: "C:\\Windows"
		},
		exec,
		fileExists: async (filePath) => files.has(filePath)
	});
}

describe("DisplayFusionClient", () => {
	it("rejects non-Windows platforms", async () => {
		const client = new DisplayFusionClient({ platform: "linux" });
		await expect(client.discover()).rejects.toMatchObject({ code: "unsupported-platform" });
	});

	it("discovers DisplayFusionCommand.exe from the default install folders", async () => {
		const files = new Set(["C:\\Program Files\\DisplayFusion\\DisplayFusionCommand.exe"]);
		const exec = vi.fn<ExecFn>().mockResolvedValue({ stdout: "[]", stderr: "", code: 0 });
		const client = windowsClient(exec, files);

		await expect(client.discover()).resolves.toEqual({
			installDir: "C:\\Program Files\\DisplayFusion",
			commandPath: "C:\\Program Files\\DisplayFusion\\DisplayFusionCommand.exe",
			scriptingDllPath: "C:\\Program Files\\DisplayFusion\\DisplayFusionScripting.dll"
		});
	});

	it("uses a custom DisplayFusionCommand.exe path when it exists", async () => {
		const custom = "D:\\Apps\\DisplayFusion\\DisplayFusionCommand.exe";
		const client = windowsClient(vi.fn<ExecFn>(), new Set([custom]));

		await expect(client.discover(custom)).resolves.toMatchObject({
			commandPath: custom,
			installDir: "D:\\Apps\\DisplayFusion"
		});
	});

	it("rejects a custom path that is not DisplayFusionCommand.exe", async () => {
		const client = windowsClient(vi.fn<ExecFn>(), new Set(["C:\\Windows\\notepad.exe"]));
		await expect(client.discover("C:\\Windows\\notepad.exe")).rejects.toBeInstanceOf(DisplayFusionError);
	});

	it("lists profiles from the scripting API when it returns names", async () => {
		const files = new Set([
			"C:\\Program Files\\DisplayFusion\\DisplayFusionCommand.exe",
			"C:\\Program Files\\DisplayFusion\\DisplayFusionScripting.dll"
		]);
		const exec = vi.fn<ExecFn>().mockImplementation(async (_file, args) => {
			const script = args.at(-1) ?? "";
			if (script.includes("GetMonitorProfiles")) {
				return { stdout: '["Office","Gaming"]', stderr: "", code: 0 };
			}
			return { stdout: "[]", stderr: "", code: 0 };
		});
		const client = windowsClient(exec, files);
		const install = await client.discover();

		await expect(client.listProfiles(install)).resolves.toEqual({
			profiles: ["Gaming", "Office"],
			source: "scripting-dll"
		});
	});

	it("falls back to the registry store when the scripting API returns nothing", async () => {
		const files = new Set(["C:\\Program Files\\DisplayFusion\\DisplayFusionCommand.exe"]);
		const exec = vi.fn<ExecFn>().mockImplementation(async (_file, args) => {
			const script = args.at(-1) ?? "";
			if (script.includes("MonitorConfig")) {
				return { stdout: '["Travel"]', stderr: "", code: 0 };
			}
			return { stdout: "[]", stderr: "", code: 0 };
		});
		const client = windowsClient(exec, files);
		const install = await client.discover();
		const listed = await client.listProfiles(install);

		expect(listed.source).toBe("registry");
		expect(listed.profiles).toEqual(["Travel"]);
	});

	it("loads a profile with the documented -monitorloadprofile switch", async () => {
		const commandPath = "C:\\Program Files\\DisplayFusion\\DisplayFusionCommand.exe";
		const exec = vi.fn<ExecFn>().mockResolvedValue({ stdout: "", stderr: "", code: 0 });
		const client = windowsClient(exec, new Set([commandPath]));

		await client.loadProfile(commandPath, "Office Dual");

		expect(exec).toHaveBeenCalledWith(
			commandPath,
			["-monitorloadprofile", "Office Dual"],
			expect.objectContaining({ windowsHide: true })
		);
	});

	it("surfaces a load failure when DisplayFusionCommand.exe returns a non-zero exit code", async () => {
		const commandPath = "C:\\Program Files\\DisplayFusion\\DisplayFusionCommand.exe";
		const exec = vi.fn<ExecFn>().mockResolvedValue({ stdout: "", stderr: "missing profile", code: 1 });
		const client = windowsClient(exec, new Set([commandPath]));

		await expect(client.loadProfile(commandPath, "Missing")).rejects.toMatchObject({
			code: "load-failed"
		});
	});
});
