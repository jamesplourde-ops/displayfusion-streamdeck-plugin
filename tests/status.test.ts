import { describe, expect, it } from "vitest";

import { statusForSelection, titleForStatus } from "../src/displayfusion/status";

describe("titleForStatus", () => {
	it("uses the selected profile name as the key title", () => {
		expect(titleForStatus({ kind: "ready", profileName: "Office Dual" })).toBe("Office Dual");
	});

	it("uses visible error titles for missing setup states", () => {
		expect(titleForStatus({ kind: "unset" })).toBe("Set Profile");
		expect(titleForStatus({ kind: "missing-df" })).toBe("No DF");
		expect(titleForStatus({ kind: "no-profiles" })).toBe("No Profiles");
		expect(titleForStatus({ kind: "error" })).toBe("Error");
	});
});

describe("statusForSelection", () => {
	it("treats blank names as unset", () => {
		expect(statusForSelection("  ")).toEqual({ kind: "unset" });
		expect(statusForSelection("Gaming")).toEqual({ kind: "ready", profileName: "Gaming" });
	});
});
