# orca-widget-api

Downloads the SAC API Facade (the `@sap/orca-widget-api` package) from an npm registry and copies its `dist/` folder into the sap.ui.integration thirdparty directory. It also prepends SAP copyright headers to all source files and updates the version in `.library`. The script does not modify `THIRDPARTY.txt`.

## Usage

From `src/sap.ui.integration`:

```bash
npm run update-orca-widget-api
```

Or directly:

```bash
cd lib/orca-widget-api
npm install
node index.js --version <version> [--registry <url>]
```

## Registry Resolution

The `@sap/orca-widget-api` package is only available on an internal SAP npm registry. The registry URL is resolved in the following order:

1. Explicit `--registry <url>` CLI argument
2. Automatically derived from `~/.m2/settings.xml` — reads the `npm.registry` property from the `release.build` profile

If neither source provides a registry URL, the script exits with an error.

## What It Does

1. Downloads and extracts the specified version of `@sap/orca-widget-api` to `tmp/orca-widget-api/`
2. Deletes `src/sap.ui.integration/src/sap/ui/integration/thirdparty/orca-widget-api/` to remove resources left over from previous versions
3. Copies the contents of its `dist/` folder to the clean `thirdparty/orca-widget-api/` directory
4. Prepends `/*! * ${copyright} */` headers to all `.js`, `.ts`, and `.css` files
5. Updates the version of the existing `orca-widget-api` entry in `.library`, preserving its PPMS ID, license, and other metadata
6. Removes the temporary extraction directory and reports the follow-up steps required after the version upgrade

The `.library` entry must already exist; the script reports an error if it is missing.

## After Running

1. Verify that the `orca-widget-api` version in `.library` matches the requested version.
2. Create or update the repository's `THIRDPARTY.txt` manually following **Maintaining Third-Party Software Metadata**. This documentation is only available in the internal Wiki; search for its title to find it.
