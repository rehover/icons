import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { formatProvenance, stripProvenance } from "@rehover/schema";
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { add } from "./commands/add.js";
import { doctor } from "./commands/doctor.js";
import { init } from "./commands/init.js";
import { update } from "./commands/update.js";
import { readConfig } from "./project/config.js";
import { inspectProject } from "./project/inspect.js";
import { isUnmodified } from "./registry/retarget.js";
import { CliError } from "./ui/log.js";
import {
  writeFixtureProject,
  writeFixtureRegistry,
} from "./test-support/fixture-registry.js";

/**
 * `update` is the command with the most destructive potential in the whole
 * project: it writes over files in someone's repository. These tests exist
 * mostly to prove the cases where it must NOT write.
 */

let registryDir: string;
let projectDir: string;

beforeEach(async () => {
  const root = await mkdtemp(path.join(tmpdir(), "rehover-update-"));
  registryDir = path.join(root, "registry");
  projectDir = path.join(root, "project");

  await writeFixtureRegistry(registryDir);
  await writeFixtureProject(projectDir);

  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);

  await init({ cwd: projectDir, yes: true, registry: registryDir, install: false });
  await add(["bell"], { cwd: projectDir, registry: registryDir, install: false });
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(path.dirname(registryDir), { recursive: true, force: true });
});

const iconFile = () => path.join(projectDir, "src/components/rehover/icons/Bell.tsx");

const runUpdate = (options: Omit<Parameters<typeof update>[1], "cwd"> = {}) =>
  update([], { cwd: projectDir, registry: registryDir, ...options });

/**
 * Rewrite an installed file so it looks like it came from an older registry,
 * while keeping its provenance hash honest.
 */
async function pretendOutdated(version: string): Promise<void> {
  const current = await readFile(iconFile(), "utf8");
  const body = stripProvenance(current);
  const hash = createHash("sha256").update(body).digest("hex");

  await writeFile(
    iconFile(),
    `${formatProvenance({ id: "bell", version, hash })}\n${body}`,
    "utf8",
  );
}

describe("update", () => {
  it("leaves an already-current icon alone", async () => {
    const before = await readFile(iconFile(), "utf8");

    await runUpdate();

    expect(await readFile(iconFile(), "utf8")).toBe(before);
  });

  it("replaces an outdated icon we wrote and nobody touched", async () => {
    await pretendOutdated("0.0.1");

    await runUpdate();

    const after = await readFile(iconFile(), "utf8");
    expect(after).toContain("v0.1.0");
    expect(isUnmodified(after)).toBe(true);
  });

  it("keeps an icon the user has edited", async () => {
    await pretendOutdated("0.0.1");
    const edited = `${await readFile(iconFile(), "utf8")}\n// my change\n`;
    await writeFile(iconFile(), edited, "utf8");

    await runUpdate();

    // The single most important assertion in the suite. Vendoring source is
    // only defensible if the tool that wrote it can be trusted not to take it
    // back.
    expect(await readFile(iconFile(), "utf8")).toBe(edited);
  });

  it("replaces an edited icon only when forced", async () => {
    await pretendOutdated("0.0.1");
    await writeFile(iconFile(), `${await readFile(iconFile(), "utf8")}\n// mine\n`, "utf8");

    await runUpdate({ force: true });

    const after = await readFile(iconFile(), "utf8");
    expect(after).not.toContain("// mine");
    expect(isUnmodified(after)).toBe(true);
  });

  it("treats a wholesale replacement as missing rather than editable", async () => {
    // Nothing on disk claims to be this icon any more, so there is nothing to
    // update â€” `add --overwrite` is the honest way back.
    await writeFile(iconFile(), "export const Bell = () => null;\n", "utf8");

    const config = await readConfig(projectDir);
    if (config === null) throw new Error("no config");

    expect((await inspectProject(projectDir, config, "0.1.0"))[0]?.status).toBe("missing");
  });

  it("writes nothing under --dry-run", async () => {
    await pretendOutdated("0.0.1");
    const before = await readFile(iconFile(), "utf8");

    await runUpdate({ dryRun: true });

    expect(await readFile(iconFile(), "utf8")).toBe(before);
  });

  it("follows a renamed file rather than resurrecting the original", async () => {
    await pretendOutdated("0.0.1");

    const renamed = path.join(
      projectDir,
      "src/components/rehover/icons/NotificationBell.tsx",
    );
    await writeFile(renamed, await readFile(iconFile(), "utf8"), "utf8");
    await rm(iconFile());

    await runUpdate();

    // Renaming an installed icon is exactly the ownership the project promises.
    // Writing `Bell.tsx` back alongside it would silently duplicate the icon.
    expect(await readFile(renamed, "utf8")).toContain("v0.1.0");
    await expect(readFile(iconFile(), "utf8")).rejects.toThrow();
  });

  it("refuses to update an icon that is not installed", async () => {
    await expect(
      update(["nope"], { cwd: projectDir, registry: registryDir }),
    ).rejects.toThrow(CliError);
  });

  it("refreshes the vendored runtime and records the new version", async () => {
    const config = await readConfig(projectDir);
    await writeFile(
      path.join(projectDir, "rehover.json"),
      JSON.stringify({ ...config, runtimeVersion: "0.0.1" }, null, 2),
      "utf8",
    );

    await runUpdate({ runtime: true });

    expect((await readConfig(projectDir))?.runtimeVersion).toBe("0.1.0");
  });

  it("keeps runtime files the user has edited", async () => {
    const runtimeFile = path.join(
      projectDir,
      "src/components/rehover/runtime/index.ts",
    );
    const edited = `${await readFile(runtimeFile, "utf8")}\n// my helper\n`;
    await writeFile(runtimeFile, edited, "utf8");

    await runUpdate({ runtime: true });

    expect(await readFile(runtimeFile, "utf8")).toBe(edited);
  });
});

describe("inspectProject", () => {
  it("classifies clean, outdated, modified and missing", async () => {
    const config = await readConfig(projectDir);
    if (config === null) throw new Error("no config");

    expect((await inspectProject(projectDir, config, "0.1.0"))[0]?.status).toBe("clean");

    await pretendOutdated("0.0.1");
    expect((await inspectProject(projectDir, config, "0.1.0"))[0]?.status).toBe(
      "outdated",
    );

    await writeFile(iconFile(), `${await readFile(iconFile(), "utf8")}\n// x\n`, "utf8");
    expect((await inspectProject(projectDir, config, "0.1.0"))[0]?.status).toBe(
      "modified",
    );

    await rm(iconFile());
    expect((await inspectProject(projectDir, config, "0.1.0"))[0]?.status).toBe("missing");
  });
});

describe("doctor", () => {
  it("passes on a healthy project", async () => {
    expect(await doctor({ cwd: projectDir, registry: registryDir })).toBe(true);
  });

  it("treats an edited icon as information, not a fault", async () => {
    await writeFile(iconFile(), `${await readFile(iconFile(), "utf8")}\n// x\n`, "utf8");

    // Editing icons is the point of the project. Exiting non-zero here would
    // make `doctor` useless in the pre-commit hook where people would run it.
    expect(await doctor({ cwd: projectDir, registry: registryDir })).toBe(true);
  });

  it("treats a pending update as information, not a fault", async () => {
    await pretendOutdated("0.0.1");

    expect(await doctor({ cwd: projectDir, registry: registryDir })).toBe(true);
  });

  it("fails when an installed icon's file has gone", async () => {
    await rm(iconFile());

    expect(await doctor({ cwd: projectDir, registry: registryDir })).toBe(false);
  });

  it("fails when the vendored runtime is missing", async () => {
    await rm(path.join(projectDir, "src/components/rehover/runtime"), {
      recursive: true,
    });

    expect(await doctor({ cwd: projectDir, registry: registryDir })).toBe(false);
  });
});
