export type KeyStatus =
	| { kind: "unset" }
	| { kind: "ready"; profileName: string }
	| { kind: "missing-df" }
	| { kind: "no-profiles" }
	| { kind: "error" };

export function titleForStatus(status: KeyStatus): string {
	switch (status.kind) {
		case "unset":
			return "Set Profile";
		case "ready":
			return status.profileName;
		case "missing-df":
			return "No DF";
		case "no-profiles":
			return "No Profiles";
		case "error":
			return "Error";
	}
}

export function statusForSelection(profileName: string | undefined): KeyStatus {
	const name = profileName?.trim();
	return name ? { kind: "ready", profileName: name } : { kind: "unset" };
}
