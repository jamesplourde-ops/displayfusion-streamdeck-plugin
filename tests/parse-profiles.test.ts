import { describe, expect, it } from "vitest";

import {
	parseProfileNamesFromJson,
	parseProfileNamesFromRegQuery,
	uniqueSortedNames
} from "../src/displayfusion/parse-profiles";

describe("parseProfileNamesFromRegQuery", () => {
	it("reads Name values from MonitorConfig and MonitorProfiles keys", () => {
		const output = `
HKEY_CURRENT_USER\\Software\\Binary Fortress Software\\DisplayFusion\\MonitorConfig\\11111111-1111-1111-1111-111111111111
    Name    REG_SZ    Office
    Monitor0_ID    REG_SZ    1

HKEY_CURRENT_USER\\Software\\Binary Fortress Software\\DisplayFusion\\MonitorProfiles\\22222222-2222-2222-2222-222222222222
    ProfileName    REG_SZ    Gaming Rig
    Monitor0_ID    REG_SZ    2

HKEY_CURRENT_USER\\Software\\Binary Fortress Software\\DisplayFusion\\Wallpaper\\33333333-3333-3333-3333-333333333333
    Name    REG_SZ    Default Profile
`;

		expect(parseProfileNamesFromRegQuery(output)).toEqual(["Gaming Rig", "Office"]);
	});

	it("ignores empty names and duplicates that differ only by case", () => {
		const output = `
HKEY_CURRENT_USER\\Software\\Binary Fortress Software\\DisplayFusion\\MonitorConfig\\aaa
    Name    REG_SZ    Desk
HKEY_CURRENT_USER\\Software\\Binary Fortress Software\\DisplayFusion\\MonitorConfig\\bbb
    Name    REG_SZ    desk
HKEY_CURRENT_USER\\Software\\Binary Fortress Software\\DisplayFusion\\MonitorConfig\\ccc
    Name    REG_SZ    
`;

		expect(parseProfileNamesFromRegQuery(output)).toEqual(["Desk"]);
	});
});

describe("parseProfileNamesFromJson", () => {
	it("accepts a JSON array or a single PowerShell string", () => {
		expect(parseProfileNamesFromJson('["Office","Gaming"]')).toEqual(["Gaming", "Office"]);
		expect(parseProfileNamesFromJson('"Laptop"')).toEqual(["Laptop"]);
		expect(parseProfileNamesFromJson("")).toEqual([]);
	});
});

describe("uniqueSortedNames", () => {
	it("sorts case-insensitively and drops blanks", () => {
		expect(uniqueSortedNames([" zeta ", "", "Alpha", "alpha"])).toEqual(["Alpha", "zeta"]);
	});
});
