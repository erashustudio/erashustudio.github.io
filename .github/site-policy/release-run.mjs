import {checkRelease} from './release.mjs';
const [, , root, mode] = process.argv;
if (!['repository', 'release'].includes(mode)) process.exit(2);
process.stdout.write(JSON.stringify(checkRelease(root, {repository: mode === 'repository'})));
