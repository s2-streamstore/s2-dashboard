import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

function readPackageVersion(pkgPath: string): string {
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as {
    version?: string;
  };
  if (!pkg.version) {
    throw new Error(`Missing version in ${pkgPath}`);
  }
  return pkg.version;
}

function readInstalledPackageVersion(name: string): string {
  const require = createRequire(import.meta.url);
  let dir = dirname(require.resolve(name));
  while (true) {
    const candidate = join(dir, 'package.json');
    try {
      const pkg = JSON.parse(readFileSync(candidate, 'utf8')) as {
        name?: string;
        version?: string;
      };
      if (pkg.name === name && pkg.version) {
        return pkg.version;
      }
    } catch {
      // Keep walking up from the resolved entrypoint to the package root.
    }
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error(`Could not find package.json for ${name}`);
    }
    dir = parent;
  }
}

export function resolveLiteBuildVersions(): {
  dashboardVersion: string;
  sdkVersion: string;
} {
  const litePkgPath = fileURLToPath(new URL('./package.json', import.meta.url));
  return {
    dashboardVersion: readPackageVersion(litePkgPath),
    sdkVersion: readInstalledPackageVersion('@s2-dev/streamstore'),
  };
}
