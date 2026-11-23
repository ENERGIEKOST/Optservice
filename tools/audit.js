const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');

const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const duplicates = [...new Set(ids.filter((v, i) => ids.indexOf(v) !== i))];
console.log('IDs:', ids.length, '| duplicates:', duplicates.length ? duplicates.join(', ') : 'none');

const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((u) => !u.startsWith('#') && !/^(https?:|tel:|mailto:)/.test(u));

let missing = 0;
for (const ref of refs) {
    const file = ref.replace(/^\//, '');
    if (!fs.existsSync(file)) {
        console.log('MISSING FILE:', ref);
        missing++;
    }
}
console.log('Local refs:', refs.length, '| missing:', missing);

for (const tag of ['div', 'section', 'g', 'svg', 'a', 'ul', 'li', 'form', 'button', 'main', 'header', 'footer']) {
    const open = (html.match(new RegExp('<' + tag + '(?=[\\s>])', 'g')) || []).length;
    const close = (html.match(new RegExp('</' + tag + '>', 'g')) || []).length;
    if (open !== close) console.log('TAG MISMATCH:', tag, 'open=' + open, 'close=' + close);
}

const stubs = [...html.matchAll(/ССЫЛКА_НА_[^"<]+/g)];
console.log('Placeholder stubs:', stubs.length);
