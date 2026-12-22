import { copyFileSync } from 'node:fs';

// The two files together describe the licence for this build.
for (const name of ['LICENCE', 'LICENCE.orig']) {
	copyFileSync(name, `build/${name}`);
}
