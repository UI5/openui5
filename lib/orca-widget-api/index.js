import { readFile, writeFile, cp, rm, mkdir, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import pacote from "pacote";

const __dirname = dirname(fileURLToPath(import.meta.url));
const TARGET_DIR = join(
	__dirname,
	"../../src/sap.ui.integration/src/sap/ui/integration/thirdparty/orca-widget-api"
);
const TEMP_DIR = join(__dirname, "../../tmp/orca-widget-api");
const LIBRARY_FILE = join(
	__dirname,
	"../../src/sap.ui.integration/src/sap/ui/integration/.library"
);
const PACKAGE_NAME = "@sap/orca-widget-api";
const COPYRIGHT_HEADER = "/*!\n * ${copyright}\n */\n";

function parseArgs(args) {
	const parsed = {};
	for (let i = 0; i < args.length; i++) {
		if (args[i] === "--registry" && args[i + 1]) {
			parsed.registry = args[++i];
		} else if (args[i] === "--version" && args[i + 1]) {
			parsed.version = args[++i];
		}
	}
	return parsed;
}

async function getRegistryFromMavenSettings() {
	const settingsPath = join(homedir(), ".m2", "settings.xml");
	if (!existsSync(settingsPath)) {
		return null;
	}

	const content = await readFile(settingsPath, "utf-8");

	const profileMatch = content.match(
		/<profile>\s*<id>release\.build<\/id>([\s\S]*?)<\/profile>/
	);
	if (!profileMatch) {
		return null;
	}

	const registryMatch = profileMatch[1].match(
		/<npm\.registry>(.*?)<\/npm\.registry>/
	);
	if (!registryMatch) {
		return null;
	}

	return registryMatch[1].trim();
}

async function prependCopyrightHeader(dir) {
	const entries = await readdir(dir);
	for (const entry of entries) {
		const fullPath = join(dir, entry);
		const info = await stat(fullPath);
		if (info.isDirectory()) {
			await prependCopyrightHeader(fullPath);
		} else if (
			entry.endsWith(".js") ||
			entry.endsWith(".ts") ||
			entry.endsWith(".css")
		) {
			const content = await readFile(fullPath, "utf-8");
			await writeFile(fullPath, COPYRIGHT_HEADER + content);
		}
	}
}

async function updateLibraryFile(version) {
	const content = await readFile(LIBRARY_FILE, "utf-8");

	const versionPattern =
		/(<lib\b(?=[^>]*\bname="orca-widget-api")[^>]*\bversion=")[^"]*(")/;

	if (!versionPattern.test(content)) {
		throw new Error("No orca-widget-api version found in .library.");
	}

	// Preserve the PPMS ID and all other metadata configured during initial setup.
	const updatedContent = content.replace(
		versionPattern, (_, prefix, suffix) => prefix + version + suffix
	);
	await writeFile(LIBRARY_FILE, updatedContent);
	console.log("Updated orca-widget-api version in .library.");
}

async function run() {
	const args = parseArgs(process.argv.slice(2));

	if (!args.version) {
		console.error("Error: --version is required");
		console.error(
			"Usage: node index.js --version <version> [--registry <url>]"
		);
		process.exit(1);
	}

	let registry = args.registry;
	if (!registry) {
		console.log(
			"No --registry provided, reading from ~/.m2/settings.xml"
			+ " (release.build profile)..."
		);
		registry = await getRegistryFromMavenSettings();
	}

	if (!registry) {
		console.error(
			"Error: No registry found. Provide --registry or ensure"
			+ " ~/.m2/settings.xml contains npm.registry in the"
			+ " release.build profile."
		);
		process.exit(1);
	}

	const spec = `${PACKAGE_NAME}@${args.version}`;
	console.log(`Downloading ${spec} from ${registry}...`);

	await rm(TEMP_DIR, { recursive: true, force: true });
	await mkdir(TEMP_DIR, { recursive: true });

	await pacote.extract(spec, TEMP_DIR, { registry });
	console.log("Package extracted to temp directory.");

	const distDir = join(TEMP_DIR, "dist");
	if (!existsSync(distDir)) {
		console.error(`Error: No dist/ folder found in ${spec}`);
		await rm(TEMP_DIR, { recursive: true, force: true });
		process.exit(1);
	}

	// Remove obsolete assets from previous versions before copying the new resources.
	await rm(TARGET_DIR, { recursive: true, force: true });
	await mkdir(TARGET_DIR, { recursive: true });
	await cp(distDir, TARGET_DIR, { recursive: true });
	console.log(`Copied dist/ contents to ${TARGET_DIR}`);

	await prependCopyrightHeader(TARGET_DIR);
	console.log("Prepended copyright headers to source files.");

	await updateLibraryFile(args.version);

	await rm(TEMP_DIR, { recursive: true, force: true });
	console.log("Done.");
	console.log(`Please verify that the orca-widget-api version is ${args.version} in .library.`);
	console.log(`Create or update THIRDPARTY.txt manually for version ${args.version}, following`);
	console.log(
		"\"Maintaining Third-Party Software Metadata\" (search for this title in the internal Wiki)."
	);
}

run();
