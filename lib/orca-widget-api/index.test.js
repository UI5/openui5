import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const VERSION = "0.1.2";
const LIBRARY = `<thirdparty>
    <lib name="other" version="1.0.0" id="other-id"></lib>
    <lib version="0.0.35" name="orca-widget-api" npmName="@sap/orca-widget-api" id="73554900100200028393">
        <license url="https://example.invalid/license" type="Apache-2.0"></license>
        <copyright>SAP</copyright>
        <pattern>sap/ui/integration/thirdparty/orca-widget-api/**</pattern>
    </lib>
</thirdparty>
`;
const THIRDPARTY = "Component: Other, version: 0.0.35\n\n"
	+ "Component: SAP Analytics Cloud Widget API, version: 0.0.35\r\n"
	+ "Copyright: SAP\r\nLicense: Apache-2.0\r\n"
	+ "\nLicense text with mixed line endings\r\nUnchanged\n";

async function createFixture(t, library = LIBRARY, thirdparty = THIRDPARTY) {
	const root = await mkdtemp(join(tmpdir(), "orca-widget-api-test-"));
	t.after(() => rm(root, { recursive: true, force: true }));
	const scriptDir = join(root, "lib/orca-widget-api");
	const pacoteDir = join(scriptDir, "node_modules/pacote");
	const libraryDir = join(root, "src/sap.ui.integration/src/sap/ui/integration");
	await mkdir(pacoteDir, { recursive: true });
	await mkdir(libraryDir, { recursive: true });
	await cp(new URL("./index.js", import.meta.url), join(scriptDir, "index.js"));
	await writeFile(join(scriptDir, "package.json"), JSON.stringify({ type: "module" }));

	// Stub only the download; run the real CLI and metadata updates in an isolated repository.
	await writeFile(join(pacoteDir, "package.json"), JSON.stringify({ type: "module", exports: "./index.js" }));
	await writeFile(join(pacoteDir, "index.js"), `
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
export default {
    async extract(spec, target) {
        await mkdir(join(target, "dist"));
        await writeFile(join(target, "dist/index.js"), "export default {};\\n");
    }
};
`);

	const libraryFile = join(libraryDir, ".library");
	const thirdpartyFile = join(root, "THIRDPARTY.txt");
	await writeFile(libraryFile, library);
	if (thirdparty !== null) {
		await writeFile(thirdpartyFile, thirdparty);
	}
	return {
		libraryFile,
		thirdpartyFile,
		targetDir: join(libraryDir, "thirdparty/orca-widget-api"),
		tempDir: join(root, "tmp/orca-widget-api"),
		run() {
			return spawnSync(process.execPath, [
				join(scriptDir, "index.js"), "--version", VERSION, "--registry", "https://registry.invalid"
			], { encoding: "utf-8" });
		}
	};
}

test("updates .library and leaves THIRDPARTY.txt untouched on repeated runs", async (t) => {
	const fixture = await createFixture(t);
	for (let i = 0; i < 2; i++) {
		const result = fixture.run();
		assert.equal(result.status, 0, result.stderr);
		assert.doesNotMatch(result.stdout, /TODO|Update the PPMS ID/);
		assert.ok(result.stdout.includes(
			`Please verify that the orca-widget-api version is ${VERSION} in .library.`
		));
		assert.ok(result.stdout.includes(`Create or update THIRDPARTY.txt manually for version ${VERSION}`));
		assert.match(result.stdout, /Maintaining Third-Party Software Metadata/);
		assert.match(result.stdout, /internal Wiki/);
		assert.equal(
			await readFile(fixture.libraryFile, "utf-8"),
			LIBRARY.replace("version=\"0.0.35\"", `version="${VERSION}"`)
		);
		assert.equal(await readFile(fixture.thirdpartyFile, "utf-8"), THIRDPARTY);
	}
});

test("replaces orca-widget-api on every run without deleting other thirdparty resources", async (t) => {
	const fixture = await createFixture(t);
	const otherResource = join(fixture.targetDir, "../other.js");
	const content = "/*!\n * ${copyright}\n */\nexport default {};\n";

	for (let i = 0; i < 2; i++) {
		await mkdir(join(fixture.targetDir, "obsolete/nested"), { recursive: true });
		await writeFile(join(fixture.targetDir, "obsolete/nested/stale.js"), "stale");
		await writeFile(join(fixture.targetDir, "index.js"), "old content");
		await writeFile(otherResource, "other resource");

		const result = fixture.run();
		assert.equal(result.status, 0, result.stderr);
		assert.equal(await readFile(join(fixture.targetDir, "index.js"), "utf-8"), content);
		await assert.rejects(readFile(join(fixture.targetDir, "obsolete/nested/stale.js")), { code: "ENOENT" });
		assert.equal(await readFile(otherResource, "utf-8"), "other resource");
		await assert.rejects(readFile(join(fixture.tempDir, "dist/index.js")), { code: "ENOENT" });
	}
});

test("reports a missing .library entry instead of recreating a PPMS placeholder", async (t) => {
	const library = "<thirdparty></thirdparty>\n";
	const fixture = await createFixture(t, library);
	const result = fixture.run();
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /No orca-widget-api version found in \.library/);
	assert.equal(await readFile(fixture.libraryFile, "utf-8"), library);
	assert.equal(await readFile(fixture.thirdpartyFile, "utf-8"), THIRDPARTY);
});

test("succeeds without a SAC entry in THIRDPARTY.txt and leaves the file untouched", async (t) => {
	const thirdparty = "Component: Other, version: 0.0.35\n";
	const fixture = await createFixture(t, LIBRARY, thirdparty);
	const result = fixture.run();
	assert.equal(result.status, 0, result.stderr);
	assert.equal(await readFile(fixture.thirdpartyFile, "utf-8"), thirdparty);
});

test("succeeds without THIRDPARTY.txt and does not create it", async (t) => {
	const fixture = await createFixture(t, LIBRARY, null);
	const result = fixture.run();
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /Create or update THIRDPARTY\.txt manually/);
	await assert.rejects(readFile(fixture.thirdpartyFile), { code: "ENOENT" });
});
