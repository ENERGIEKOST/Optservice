// Органические «островные» контуры регионов: скруглённые углы + лёгкое
// раздувание формы. Гладкие bezier-дуги вместо ломаных — выглядит
// аккуратно, отрисовка быстрая (10-11 точек на регион).
const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

// Географически достоверные опорные полигоны (как настоящие границы, упрощённо)
const regions = {
    kher: [[300,530],[350,505],[420,490],[458,490],[460,530],[490,575],[470,610],[430,625],[370,618],[330,600],[285,570]],
    zap:  [[475,460],[520,448],[562,425],[555,480],[565,535],[540,570],[490,575],[460,530],[458,490]],
    dpr:  [[618,340],[625,395],[645,455],[690,465],[665,520],[610,555],[565,535],[555,480],[562,425],[585,370]],
    lpr:  [[630,300],[720,300],[750,350],[740,430],[690,465],[645,455],[625,395],[618,340]]
};

const INFLATE = 1.05; // лёгкое «раздувание» — острова чуть пухлее
const T = 0.22;       // доля среза угла (насколько круглые углы)

function fmt(n) { return String(Math.round(n * 10) / 10); }

function islandPath(pts) {
    // Центроид
    let cx = 0, cy = 0;
    pts.forEach(p => { cx += p[0]; cy += p[1]; });
    cx /= pts.length; cy /= pts.length;

    // Раздувание от центра
    const P = pts.map(p => [cx + (p[0] - cx) * INFLATE, cy + (p[1] - cy) * INFLATE]);

    const n = P.length;
    const parts = [];
    for (let i = 0; i < n; i++) {
        const prev = P[(i - 1 + n) % n];
        const cur = P[i];
        const next = P[(i + 1) % n];
        const a = [cur[0] + (prev[0] - cur[0]) * T, cur[1] + (prev[1] - cur[1]) * T];
        const b = [cur[0] + (next[0] - cur[0]) * T, cur[1] + (next[1] - cur[1]) * T];
        if (i === 0) parts.push('M' + fmt(a[0]) + ',' + fmt(a[1]));
        else parts.push('L' + fmt(a[0]) + ',' + fmt(a[1]));
        parts.push('Q' + fmt(cur[0]) + ',' + fmt(cur[1]) + ' ' + fmt(b[0]) + ',' + fmt(b[1]));
    }
    parts.push('Z');
    return parts.join('');
}

for (const [id, pts] of Object.entries(regions)) {
    const d = islandPath(pts);
    const re = new RegExp('(<path class="region-shape" data-region="' + id + '" d=")[^"]+(")');
    // В HTML путь не имеет data-атрибута — заменяем по порядку через group data-id
    const groupRe = new RegExp('(data-id="' + id + '"[\\s\\S]{0,400}?<path class="region-shape" d=")[^"]+(")', 'm');
    if (!groupRe.test(html)) {
        console.error('Не найден путь региона ' + id);
        process.exit(1);
    }
    html = html.replace(groupRe, (m, p1, p2) => p1 + d + p2);
    console.log(id + ': ' + d.length + ' байт, точек ~' + (pts.length * 2));
}

fs.writeFileSync(htmlPath, html, 'utf8');
console.log('Готово');
