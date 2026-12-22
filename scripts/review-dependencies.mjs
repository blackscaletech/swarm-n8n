import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Scoped development exposure review. These versions are not claimed to be patched.
const reviewed = {
	'css-what': [
		'7.0.0',
		'node_modules/css-what',
		'moderate',
		'tooling',
		['GHSA-4x64-245j-54h4', 'GHSA-2xp8-p559-r942', 'GHSA-9j36-46c5-8qff'],
	],
	glob: ['11.1.0', 'node_modules/glob', 'moderate', 'tooling', ['GHSA-3g3m-2fjr-6pw4']],
	minimatch: [
		'10.2.6',
		'node_modules/minimatch',
		'moderate',
		'tooling',
		['GHSA-g3hv-75wg-m249', 'GHSA-c859-jr93-m5j4'],
	],
	semver: ['7.7.3', 'node_modules/semver', 'moderate', 'tooling', ['GHSA-rfgr-cjwv-66j6']],
	tmp: [
		'0.2.4',
		'node_modules/@n8n/scan-community-package/node_modules/tmp',
		'high',
		'tooling',
		['GHSA-ph9p-34f9-6g65'],
	],
	uuid: [
		'10.0.0',
		[
			'node_modules/@langchain/classic/node_modules/uuid',
			'node_modules/@langchain/community/node_modules/uuid',
		],
		'moderate',
		'tooling',
		['GHSA-w5hq-g745-h8pq'],
	],
};
const reviewedTools = {
	'@n8n/node-cli': '1.7.3',
	'@n8n/scan-community-package': '1.8.0',
	'n8n-workflow': '2.50.14',
};
const reviewUntil = '2026-12-31T23:59:59Z';

export function reviewDependencies(report, lock, pkg, now = Date.now()) {
	assert(
		!report.error &&
			report.auditReportVersion === 2 &&
			report.vulnerabilities &&
			report.metadata?.vulnerabilities,
		'A complete npm audit report is required',
	);
	assert(now <= Date.parse(reviewUntil), 'Renew the dependency exposure review');
	for (const key of ['dependencies', 'optionalDependencies'])
		assert.deepEqual(pkg[key] ?? {}, {}, 'No external runtime dependencies');
	assert.deepEqual(pkg.bundledDependencies ?? [], []);
	assert.deepEqual(pkg.peerDependencies, { 'n8n-workflow': '*' });
	assert.equal(pkg.n8n.strict, true);
	for (const [name, version] of Object.entries(reviewedTools))
		assert.equal(pkg.devDependencies[name], version, 'Review changed tooling/peer versions');
	const findings = report.vulnerabilities;
	assert.equal(
		report.metadata.vulnerabilities.total,
		Object.keys(findings).length,
		'Incomplete audit counts',
	);
	const roots = [];
	for (const finding of Object.values(findings)) {
		assert(Array.isArray(finding.via) && finding.via.length, 'Unclassified audit entry');
		const direct = finding.via.filter((value) => typeof value === 'object');
		if (!direct.length) continue;
		const policy = reviewed[finding.name];
		assert(policy, `Unreviewed advisory package: ${finding.name}`);
		const [version, paths, severity, scope, ids] = policy;
		const expected = [paths].flat();
		assert.deepEqual(
			[...finding.nodes].sort(),
			expected,
			`Review changed dependency paths: ${finding.name}`,
		);
		for (const path of expected) {
			assert.equal(lock.packages[path]?.version, version, `Review changed ${finding.name} version`);
			assert.equal(lock.packages[path]?.dev, true, `Review runtime exposure: ${finding.name}`);
		}
		for (const advisory of direct) {
			const id = /^https:\/\/github\.com\/advisories\/(GHSA-[a-z0-9-]+)$/.exec(advisory.url)?.[1];
			assert(
				ids.includes(id) && advisory.severity === severity,
				`Unreviewed advisory or severity: ${advisory.url}`,
			);
			for (const path of expected)
				roots.push({ package: finding.name, version, path, id, severity, scope });
		}
	}
	function hasReviewedRoot(name, seen = new Set()) {
		assert(findings[name], `Missing advisory dependency: ${name}`);
		if (seen.has(name)) return false;
		seen.add(name);
		return findings[name].via
			.map((via) => typeof via === 'object' || hasReviewedRoot(via, seen))
			.some(Boolean);
	}
	for (const name of Object.keys(findings))
		assert(hasReviewedRoot(name), `Unresolved audit entry: ${name}`);
	return { reviewUntil, rawCounts: report.metadata.vulnerabilities, roots, patched: false };
}

if (
	process.argv[1] &&
	realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
) {
	const root = fileURLToPath(new URL('..', import.meta.url));
	mkdirSync(`${root}/.local`, { recursive: true });
	rmSync(`${root}/.local/dependency-review.json`, { force: true });
	const result = spawnSync('npm', ['audit', '--json'], {
		cwd: root,
		encoding: 'utf8',
		timeout: 60000,
		maxBuffer: 5 * 1024 * 1024,
	});
	writeFileSync(`${root}/.local/dependency-audit.json`, result.stdout ?? '', { mode: 0o600 });
	assert(!result.error && [0, 1].includes(result.status), 'npm audit did not complete');
	const read = (path) => JSON.parse(readFileSync(`${root}/${path}`, 'utf8'));
	const review = reviewDependencies(
		read('.local/dependency-audit.json'),
		read('package-lock.json'),
		read('package.json'),
	);
	writeFileSync(`${root}/.local/dependency-review.json`, JSON.stringify(review, null, 2), {
		mode: 0o600,
	});
	console.warn(`Upstream findings remain unpatched: ${JSON.stringify(review.rawCounts)}`);
	for (const { package: name, id, scope } of review.roots)
		console.warn(`${id}: ${name}, ${scope}; see docs/dependency-exposure.md`);
	console.log(
		'Exposure review passed, not a clean audit. Package boundary, official scanner and native host checks remain mandatory.',
	);
}
