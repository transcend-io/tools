// TypeScript 7 ships no JS compiler API, and pnpm resolves `typescript` peers
// from the workspace package, which installs TypeScript 7 for `tsc`. These
// packages call the compiler API at runtime, so they get the TypeScript 6 API
// as a regular dependency instead.
const TYPESCRIPT_API = 'npm:@typescript/typescript6@6.0.2';

const TYPESCRIPT_API_CONSUMERS = new Set([
  '@pulumi/pulumi',
  'cosmiconfig',
  // TODO: https://linear.app/transcend/issue/LAK-66402 - Drop these two once tsdown supports TypeScript 7.
  'rolldown-plugin-dts',
  'tsdown',
]);

function readPackage(pkg) {
  if (!TYPESCRIPT_API_CONSUMERS.has(pkg.name)) {
    return pkg;
  }
  const declaresTypescript = [
    pkg.peerDependencies,
    pkg.dependencies,
    pkg.optionalDependencies,
  ].some((deps) => deps && 'typescript' in deps);
  if (!declaresTypescript) {
    return pkg;
  }
  for (const field of ['peerDependencies', 'peerDependenciesMeta', 'optionalDependencies']) {
    if (pkg[field]) {
      delete pkg[field].typescript;
    }
  }
  pkg.dependencies = { ...pkg.dependencies, typescript: TYPESCRIPT_API };
  return pkg;
}

module.exports = { hooks: { readPackage } };
