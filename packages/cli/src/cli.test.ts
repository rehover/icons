import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseProvenance } from "@rehover/schema";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { add } from "./commands/add.js";
import { init } from "./commands/init.js";
import { validate } from "./commands/validate.js";
import { readConfig } from "./project/config.js";
import { missingDependencies } from "./project/dependencies.js";
import { isUnmodified } from "./registry/retarget.js";
import { CliError } from "./ui/log.js";
import { writeFixtureProject, writeFixtureRegistry } from "./test-support/fixture-registry.js";

/**
 * End-to-end tests against a real temporary project.
 *
 * The commands are called directly rather than through a spawned process: the
 * behaviour worth pinning down is what ends up on disk, and a subprocess would
 * add startup cost and swallow stack traces without testing anything extra.
 *
 * `install: false` throughout — a test that shells out to a package manager is
 * not a test, it is a network call.
 */

let registryDir: string;
let projectDir: string;

beforeEach(async () => {
  const root = await mkdtemp(path.join(tmpdir(), "rehover-test-"));
  registryDir = path.join(root, "registry");
  projectDir = path.join(root, "project");

  await writeFixtureRegistry(registryDir);
  await writeFixtureProject(projectDir);

  // The commands are chatty by design; tests care about the filesystem.
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(path.dirname(registryDir), { recursive: true, force: true });
});

const setup = () =>
  init({ cwd: projectDir, yes: true, registry: registryDir, install: false });

const addBell = (options: { overwrite?: boolean } = {}) =>
  add(["bell"], { cwd: projectDir, registry: registryDir, install: false, ...options });

const iconFile = () => path.join(projectDir, "src/components/rehover/icons/Bell.tsx");

describe("init", () => {
  it("writes a config describing the choices it made", async () => {
    await setup();

    const config = await readConfig(projectDir);

    expect(config).toMatchObject({
      runtimeMode: "vendor",
      iconsDir: "src/components/rehover/icons",
      runtimeDir: "src/components/rehover/runtime",
      icons: [],
    });
  });

  it("vendors the runtime into the project", async () => {
    await setup();

    const entry = await readFile(
      path.join(projectDir, "src/components/rehover/runtime/index.ts"),
      "utf8",
    );

    expect(parseProvenance(entry)?.id).toBe("runtime/index.ts");
  });

  it("uses the project's tsconfig alias for the runtime import", async () => {
    await setup();

    // Emitting an alias the project does not define would break the user's
    // first build, so the detected one is used rather than an assumed default.
    expect((await readConfig(projectDir))?.runtimeImport).toBe(
      "@/components/rehover/runtime",
    );
  });

  it("falls back to a relative import when there is no alias", async () => {
    await rm(path.join(projectDir, "tsconfig.json"));
    await setup();

    expect((await readConfig(projectDir))?.runtimeImport).toBe("../runtime");
  });

  it("detects a root-level alias in a project without src/", async () => {
    await rm(path.join(projectDir, "src"), { recursive: true });
    await writeFile(
      path.join(projectDir, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { paths: { "@/*": ["./*"] } } }),
      "utf8",
    );

    await setup();

    // `"./*"` leaves a bare `*` if the trailing wildcard is stripped after the
    // slash rather than before it. The failure is silent — detection returns
    // null and the project quietly falls back to relative imports.
    expect((await readConfig(projectDir))?.runtimeImport).toBe(
      "@/components/rehover/runtime",
    );
  });

  it("does not pin a registry URL, so installs use the bundled copy", async () => {
    await setup();

    // Writing a URL here would send every later `add` to the network and
    // discard the offline, reproducible install the bundled registry provides.
    expect((await readConfig(projectDir))?.registryUrl).toBeUndefined();
  });

  it("records a registry URL when the user asks for one", async () => {
    await init({
      cwd: projectDir,
      yes: true,
      // `package` mode so this exercises the config write without init
      // reaching for the runtime manifest over a network that isn't there.
      runtime: "package",
      registry: "https://icons.internal.example.com/r",
      install: false,
    });

    expect((await readConfig(projectDir))?.registryUrl).toBe(
      "https://icons.internal.example.com/r",
    );
  });

  it("refuses to clobber an existing config without --force", async () => {
    await setup();

    await expect(setup()).rejects.toThrow(CliError);
  });

  it("reads project files that begin with a byte-order mark", async () => {
    // BOM-prefixed package.json and tsconfig.json are common in projects
    // touched by Windows editors. `JSON.parse` throws on them, and every call
    // site here swallows parse failures as "file absent" — so a BOM used to
    // mean the alias went undetected and installed dependencies were reported
    // missing, with nothing explaining why.
    // Escaped rather than written literally: an invisible BOM sitting in this
    // source file is exactly the kind of thing a stray editor save destroys.
    const BOM = "﻿";

    for (const name of ["package.json", "tsconfig.json"]) {
      const file = path.join(projectDir, name);
      await writeFile(file, `${BOM}${await readFile(file, "utf8")}`, "utf8");
    }

    await setup();

    expect((await readConfig(projectDir))?.runtimeImport).toBe(
      "@/components/rehover/runtime",
    );
    expect(await missingDependencies(projectDir, ["motion"])).toEqual([]);
  });
});

describe("add", () => {
  beforeEach(setup);

  it("writes the icon and records it in the config", async () => {
    await addBell();

    expect(await readFile(iconFile(), "utf8")).toContain("export const Bell");
    expect((await readConfig(projectDir))?.icons).toEqual(["bell"]);
  });

  it("rewrites the runtime import to the project's own specifier", async () => {
    await rm(path.join(projectDir, "tsconfig.json"));
    await rm(path.join(projectDir, "rehover.json"));
    await setup();
    await addBell();

    const source = await readFile(iconFile(), "utf8");

    expect(source).toContain('from "../runtime"');
    expect(source).not.toContain("@/components/rehover/runtime");
  });

  it("re-stamps provenance so the installed file hashes to its own header", async () => {
    await addBell();

    // The rewritten import changes the body, so a header carrying the
    // registry's hash would make every fresh install look modified.
    expect(isUnmodified(await readFile(iconFile(), "utf8"))).toBe(true);
  });

  it("is idempotent", async () => {
    await addBell();
    const first = await readFile(iconFile(), "utf8");

    await addBell();

    expect(await readFile(iconFile(), "utf8")).toBe(first);
    expect((await readConfig(projectDir))?.icons).toEqual(["bell"]);
  });

  it("keeps a version the user has edited", async () => {
    await addBell();

    const edited = `${await readFile(iconFile(), "utf8")}\n// my change\n`;
    await writeFile(iconFile(), edited, "utf8");

    await addBell();

    // This is the promise the whole provenance scheme exists to keep.
    expect(await readFile(iconFile(), "utf8")).toBe(edited);
  });

  it("replaces an edited file when told to explicitly", async () => {
    await addBell();
    await writeFile(iconFile(), "// mine\n", "utf8");

    await addBell({ overwrite: true });

    expect(await readFile(iconFile(), "utf8")).toContain("export const Bell");
  });

  it("leaves a file it did not write alone", async () => {
    const handwritten = "export const Bell = () => null;\n";
    await mkdir(path.dirname(iconFile()), { recursive: true });
    await writeFile(iconFile(), handwritten, "utf8");

    await addBell();

    expect(await readFile(iconFile(), "utf8")).toBe(handwritten);
  });

  it("resolves an icon by alias", async () => {
    await add(["notification"], {
      cwd: projectDir,
      registry: registryDir,
      install: false,
    });

    expect(await readFile(iconFile(), "utf8")).toContain("export const Bell");
  });

  it("suggests alternatives for an unknown icon", async () => {
    const failure = await add(["bel"], {
      cwd: projectDir,
      registry: registryDir,
      install: false,
    }).catch((error: unknown) => error);

    // The suggestion lives on `hint`, not in the message — the top-level
    // handler prints the two differently.
    expect(failure).toBeInstanceOf(CliError);
    expect((failure as CliError).hint).toMatch(/Did you mean: bell/);
  });

  it("writes nothing when any requested icon is unknown", async () => {
    await expect(
      add(["bell", "nope"], { cwd: projectDir, registry: registryDir, install: false }),
    ).rejects.toThrow(CliError);

    // Resolving everything up front is what keeps a typo in the second slug
    // from leaving the project half-updated.
    await expect(readFile(iconFile(), "utf8")).rejects.toThrow();
  });

  it("requires init first", async () => {
    await rm(path.join(projectDir, "rehover.json"));

    await expect(addBell()).rejects.toThrow(/has not been set up/);
  });
});

describe("validate", () => {
  beforeEach(setup);

  it("passes on a healthy project", async () => {
    await addBell();

    expect(await validate({ cwd: projectDir, registry: registryDir })).toBe(true);
  });

  it("fails when a listed icon's file is missing", async () => {
    await addBell();
    await rm(iconFile());

    expect(await validate({ cwd: projectDir, registry: registryDir })).toBe(false);
  });

  it("fails when the vendored runtime has been removed", async () => {
    await addBell();
    await rm(path.join(projectDir, "src/components/rehover/runtime"), {
      recursive: true,
    });

    expect(await validate({ cwd: projectDir, registry: registryDir })).toBe(false);
  });

  it("fails when motion is not installed", async () => {
    await addBell();
    await writeFile(
      path.join(projectDir, "package.json"),
      JSON.stringify({ name: "fixture-app", version: "1.0.0" }),
      "utf8",
    );

    expect(await validate({ cwd: projectDir, registry: registryDir })).toBe(false);
  });

  it("treats a user's edits as a note, not a failure", async () => {
    await addBell();
    await writeFile(iconFile(), `${await readFile(iconFile(), "utf8")}\n// mine\n`, "utf8");

    // Editing your icons is the point of the project, not a problem with it.
    expect(await validate({ cwd: projectDir, registry: registryDir })).toBe(true);
  });
});
