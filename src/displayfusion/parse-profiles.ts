/**
 * DisplayFusion's documented command-line tool cannot list monitor profiles.
 * Saved profiles live under the current-user registry keys that Binary Fortress
 * support has identified in public discussions:
 *   HKCU\Software\Binary Fortress Software\DisplayFusion\MonitorConfig
 *   HKCU\Software\Binary Fortress Software\DisplayFusion\MonitorProfiles
 *
 * Each profile is a GUID subkey whose display name is stored as Name
 * (and, on some older layouts, ProfileName).
 */

const PROFILE_KEY_MARKERS = ["\\MonitorConfig\\", "\\MonitorProfiles\\"] as const;
const NAME_VALUE_PATTERN = /^\s*(Name|ProfileName)\s+REG_SZ\s+(.*)\s*$/i;

export function parseProfileNamesFromRegQuery(output: string): string[] {
	const names: string[] = [];
	let insideProfileKey = false;

	for (const rawLine of output.split(/\r?\n/)) {
		const line = rawLine.trimEnd();
		if (!line.trim()) {
			continue;
		}

		if (/^HKEY_/i.test(line.trim())) {
			insideProfileKey = PROFILE_KEY_MARKERS.some((marker) =>
				line.toLowerCase().includes(marker.toLowerCase())
			);
			continue;
		}

		if (!insideProfileKey) {
			continue;
		}

		const match = NAME_VALUE_PATTERN.exec(line);
		if (!match) {
			continue;
		}

		const name = match[2].trim();
		if (name) {
			names.push(name);
		}
	}

	return uniqueSortedNames(names);
}

export function parseProfileNamesFromJson(payload: string): string[] {
	const trimmed = payload.trim();
	if (!trimmed) {
		return [];
	}

	const parsed: unknown = JSON.parse(trimmed);
	if (typeof parsed === "string") {
		return uniqueSortedNames([parsed]);
	}

	if (!Array.isArray(parsed)) {
		return [];
	}

	return uniqueSortedNames(
		parsed.filter((item): item is string => typeof item === "string").map((item) => item.trim())
	);
}

export function uniqueSortedNames(names: readonly string[]): string[] {
	const seen = new Set<string>();
	const unique: string[] = [];

	for (const name of names) {
		const trimmed = name.trim();
		if (!trimmed) {
			continue;
		}

		const key = trimmed.toLocaleLowerCase("en-US");
		if (seen.has(key)) {
			continue;
		}

		seen.add(key);
		unique.push(trimmed);
	}

	return unique.sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
}
