import { execFile } from "node:child_process";

export type ExecResult = {
	stdout: string;
	stderr: string;
	code: number;
};

export type ExecFn = (
	file: string,
	args: readonly string[],
	options?: { timeoutMs?: number; windowsHide?: boolean }
) => Promise<ExecResult>;

/**
 * Runs a Windows executable without a shell so profile names cannot be
 * reinterpreted as command-line syntax.
 */
export const defaultExec: ExecFn = (file, args, options) =>
	new Promise((resolve, reject) => {
		execFile(
			file,
			[...args],
			{
				timeout: options?.timeoutMs ?? 15000,
				windowsHide: options?.windowsHide ?? true,
				encoding: "utf8",
				maxBuffer: 10 * 1024 * 1024
			},
			(error, stdout, stderr) => {
				if (error && (error as NodeJS.ErrnoException).code === "ENOENT") {
					reject(error);
					return;
				}

				const errno = error as NodeJS.ErrnoException | null;
				const code =
					typeof errno?.code === "number"
						? errno.code
						: error
							? 1
							: 0;

				resolve({
					stdout: stdout ?? "",
					stderr: stderr ?? "",
					code
				});
			}
		);
	});
