/**
 * ============================================================
 *  build-regions-map.js
 * ------------------------------------------------------------
 *  1. Скачивает ОТКРЫТЫЕ границы административных единиц Украины
 *     (geoBoundaries gbOpen UKR ADM1, источник — OpenStreetMap,
 *     лицензия ODbL 1.0).
 *  2. Берёт только 4 нужных региона: ДНР, ЛНР, Запорожскую и
 *     Херсонскую области.
 *  3. Упрощает полигоны алгоритмом Дугласа–Пекера.
 *  4. Переводит координаты в единое SVG-пространство (Web Mercator),
 *     считает реальный bbox, viewBox с отступом 5 %, площадь и
 *     центроиды регионов.
 *  5. Встраивает готовые path-данные прямо в js/map.js
 *     (никаких внешних запросов при открытии сайта).
 *
 *  Запуск:  node tools/build-regions-map.js
 *  Обновить кэш: node tools/build-regions-map.js --refresh
 * ============================================================
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = path.join(__dirname, '.cache');
const CACHE_FILE = path.join(CACHE_DIR, 'geoBoundaries-UKR-ADM1.geojson');
const API_URL = 'https://www.geoboundaries.org/api/current/gbOpen/UKR/ADM1/';

// Порядок и подписи соответствуют data-id в index.html
const TARGETS = [
    {
        id: 'dpr',
        match: /^Donetsk Oblast$/i,
        label: 'ДНР',
        name: 'Донецкая Народная Республика'
    },
    {
        id: 'lpr',
        match: /^Luhansk Oblast$/i,
        label: 'ЛНР',
        name: 'Луганская Народная Республика'
    },
    {
        id: 'zap',
        match: /^Zaporizh?ia Oblast$/i,
        label: 'Запорожская обл.',
        name: 'Запорожская область'
    },
    {
        id: 'kher',
        match: /^Kherson Oblast$/i,
        label: 'Херсонская обл.',
        name: 'Херсонская область'
    }
];

// Допуски Дугласа–Пекера в радианах Меркатора (0.0001 ≈ 0.64 км)
const TOLERANCES = [
    0.00008, 0.00012, 0.00018, 0.00025, 0.00035,
    0.0005, 0.0007, 0.001, 0.0015, 0.002, 0.003
];

const MAX_PATH_CHARS = 38000; // оставляем запас до 50 КБ вместе с кодом
const CONTENT_WIDTH = 1000;   // ширина «полезной» части карты в единицах SVG
const PADDING = 0.05;         // 5 % отступа с каждой стороны
const LABEL_FONT = 20;        // ориентировочный размер подписи в единицах SVG

function log(...args) {
    console.log('[map-build]', ...args);
}

async function downloadGeoJson() {
    if (!process.argv.includes('--refresh') && fs.existsSync(CACHE_FILE)) {
        log('использую кэш', path.relative(ROOT, CACHE_FILE));
        return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
    }

    log('запрашиваю метаданные geoBoundaries…');
    const metaRes = await fetch(API_URL, {
        headers: { 'User-Agent': 'OptserviceMapBuilder/1.0 (+local build)' }
    });
    if (!metaRes.ok) throw new Error('metadata HTTP ' + metaRes.status);
    const meta = await metaRes.json();

    const url = meta.gjDownloadURL || meta.staticDownloadLink;
    if (!url) throw new Error('в ответе API нет ссылки на GeoJSON');

    log('скачиваю GeoJSON:', url);
    const geoRes = await fetch(url, {
        headers: { 'User-Agent': 'OptserviceMapBuilder/1.0 (+local build)' }
    });
    if (!geoRes.ok) throw new Error('geojson HTTP ' + geoRes.status);
    const geojson = await geoRes.json();

    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(geojson));
    log('кэш сохранён:', path.relative(ROOT, CACHE_FILE));
    return geojson;
}

/* ---------- Проекция ---------- */

// Web Mercator. x и y — в радианах, этого достаточно для последующей
// нормализации: карта небольшая, искажения в пределах 45–50° с.ш. малы.
function mercator(lon, lat) {
    const x = (lon * Math.PI) / 180;
    const y = Math.log(Math.tan(Math.PI / 4 + ((lat * Math.PI) / 180) / 2));
    return [x, y];
}

/* ---------- Геометрия ---------- */

function pointSegDist2(p, a, b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    if (dx === 0 && dy === 0) {
        const px = p[0] - a[0];
        const py = p[1] - a[1];
        return px * px + py * py;
    }
    let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
    t = Math.max(0, Math.min(1, t));
    const x = a[0] + t * dx;
    const y = a[1] + t * dy;
    const ex = p[0] - x;
    const ey = p[1] - y;
    return ex * ex + ey * ey;
}

// Дуглас–Пекер без рекурсии (полигоны OSM бывают очень длинными)
function douglasPeucker(points, tolerance) {
    if (points.length < 3) return points.slice();

    const keep = new Uint8Array(points.length);
    keep[0] = 1;
    keep[points.length - 1] = 1;

    const tol2 = tolerance * tolerance;
    const stack = [[0, points.length - 1]];

    while (stack.length) {
        const [start, end] = stack.pop();
        let index = -1;
        let maxDist = 0;

        for (let i = start + 1; i < end; i += 1) {
            const d = pointSegDist2(points[i], points[start], points[end]);
            if (d > maxDist) {
                maxDist = d;
                index = i;
            }
        }

        if (maxDist > tol2 && index !== -1) {
            keep[index] = 1;
            stack.push([start, index], [index, end]);
        }
    }

    const result = [];
    for (let i = 0; i < points.length; i += 1) {
        if (keep[i]) result.push(points[i]);
    }
    return result;
}

// Замкнутое кольцо упрощаем двумя половинами, иначе у первой и
// последней точки (они совпадают) база для Дугласа–Пекера вырождается.
function simplifyRing(ring, tolerance) {
    if (ring.length < 6) return ring.slice();

    const points = ring.slice(0, -1); // без дублирующей последней точки
    if (points.length < 3) return ring.slice();

    let farIndex = 1;
    let farDist = -1;
    for (let i = 1; i < points.length; i += 1) {
        const dx = points[i][0] - points[0][0];
        const dy = points[i][1] - points[0][1];
        const d = dx * dx + dy * dy;
        if (d > farDist) {
            farDist = d;
            farIndex = i;
        }
    }

    if (farIndex < 1) return ring.slice();

    const firstHalf = points.slice(0, farIndex + 1);
    const secondHalf = points.slice(farIndex).concat([points[0]]);

    const a = douglasPeucker(firstHalf, tolerance);
    const b = douglasPeucker(secondHalf, tolerance);
    const result = a.concat(b.slice(1));

    return result.length >= 4 ? result : ring.slice();
}

function ringArea(ring) {
    let area = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    }
    return area / 2;
}

function ringCentroid(ring) {
    let area = 0;
    let cx = 0;
    let cy = 0;

    for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const cross = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
        area += cross;
        cx += (ring[j][0] + ring[i][0]) * cross;
        cy += (ring[j][1] + ring[i][1]) * cross;
    }

    area /= 2;
    if (!area) return null;
    return [cx / (6 * area), cy / (6 * area)];
}

function pointInRing(point, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const xi = ring[i][0];
        const yi = ring[i][1];
        const xj = ring[j][0];
        const yj = ring[j][1];

        if ((yi > point[1]) !== (yj > point[1]) &&
            point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi) {
            inside = !inside;
        }
    }
    return inside;
}

function pointInPart(point, part) {
    if (!pointInRing(point, part[0])) return false;
    for (let i = 1; i < part.length; i += 1) {
        if (pointInRing(point, part[i])) return false;
    }
    return true;
}

function partBBox(part) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    part.forEach((ring) => {
        ring.forEach(([x, y]) => {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
        });
    });

    return { minX, minY, maxX, maxY };
}

// Запасной вариант, если площадь-центроид попал вне контура
// (бывает у сильно вогнутых / вытянутых форм). Ищем точку,
// максимально удалённую от границ.
function poleOfInaccessibility(part) {
    const box = partBBox(part);
    let best = null;
    let bestDist = -1;
    const steps = 70;

    for (let iy = 0; iy <= steps; iy += 1) {
        const y = box.minY + ((box.maxY - box.minY) * iy) / steps;
        for (let ix = 0; ix <= steps; ix += 1) {
            const x = box.minX + ((box.maxX - box.minX) * ix) / steps;
            const point = [x, y];
            if (!pointInPart(point, part)) continue;

            let dist = Infinity;
            for (const ring of part) {
                for (let i = 0; i < ring.length - 1; i += 1) {
                    const d = pointSegDist2(point, ring[i], ring[i + 1]);
                    if (d < dist) dist = d;
                    if (dist <= bestDist) break;
                }
                if (dist <= bestDist) break;
            }

            if (dist > bestDist) {
                bestDist = dist;
                best = point;
            }
        }
    }

    return best;
}

function regionCentroid(parts) {
    let totalArea = 0;
    let sx = 0;
    let sy = 0;

    parts.forEach((part) => {
        const area = Math.abs(ringArea(part[0]));
        if (!area) return;
        const c = ringCentroid(part[0]);
        if (!c) return;
        totalArea += area;
        sx += c[0] * area;
        sy += c[1] * area;
    });

    const centroid = totalArea ? [sx / totalArea, sy / totalArea] : null;
    if (centroid && parts.some((part) => pointInPart(centroid, part))) {
        return centroid;
    }

    // Центроид вне контура — берём самую «глубокую» внутреннюю точку.
    let best = centroid;
    let bestArea = -1;
    parts.forEach((part) => {
        const area = Math.abs(ringArea(part[0]));
        if (area > bestArea) {
            bestArea = area;
            const pole = poleOfInaccessibility(part);
            if (pole) best = pole;
        }
    });
    return best;
}

/* ---------- Подготовка регионов ---------- */

function extractParts(feature) {
    const geometry = feature.geometry;
    if (!geometry) return [];

    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;

    const parts = polygons.map((rings) =>
        rings.map((ring) => ring.map(([lon, lat]) => mercator(lon, lat)))
    );

    // Отбрасываем совсем мелкие острова: они не видны, но дают много байтов.
    const areas = parts.map((part) => Math.abs(ringArea(part[0])));
    const maxArea = Math.max(...areas);

    return parts.filter((part, i) => areas[i] >= maxArea * 0.005);
}

function simplifyParts(parts, tolerance) {
    return parts.map((part) => part.map((ring) => simplifyRing(ring, tolerance)));
}

function mapParts(parts, transform) {
    return parts.map((part) =>
        part.map((ring) => ring.map(([x, y]) => transform(x, y)))
    );
}

function partsToPath(parts) {
    let d = '';
    parts.forEach((part) => {
        part.forEach((ring) => {
            if (ring.length < 3) return;
            d += 'M' + ring[0][0] + ',' + ring[0][1];
            for (let i = 1; i < ring.length; i += 1) {
                d += ' ' + ring[i][0] + ',' + ring[i][1];
            }
            d += 'Z';
        });
    });
    return d;
}

function partsBBox(parts) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    parts.forEach((part) => {
        part.forEach((ring) => {
            ring.forEach(([x, y]) => {
                if (x < minX) minX = x;
                if (y < minY) minY = y;
                if (x > maxX) maxX = x;
                if (y > maxY) maxY = y;
            });
        });
    });

    return { minX, minY, maxX, maxY };
}

function round1(value) {
    return Math.round(value * 10) / 10;
}

/* ---------- Основной сценарий ---------- */

async function main() {
    const geojson = await downloadGeoJson();
    log('всего фич в наборе:', geojson.features.length);

    const regions = TARGETS.map((target) => {
        const feature = geojson.features.find(
            (f) => target.match.test((f.properties && f.properties.shapeName) || '')
        );
        if (!feature) throw new Error('не найден регион: ' + target.name);
        return { target, parts: extractParts(feature) };
    });

    regions.forEach((region) => {
        if (!region.parts.length) throw new Error('пустая геометрия: ' + region.target.name);
        log('найден', region.target.name, '— частей:', region.parts.length);
    });

    // Подбираем максимально подробный допуск, который укладывается в лимит.
    let chosenTolerance = TOLERANCES[TOLERANCES.length - 1];
    let chosen = null;

    for (const tolerance of TOLERANCES) {
        const simplified = regions.map((region) => ({
            target: region.target,
            parts: simplifyParts(region.parts, tolerance)
        }));

        const rawBox = partsBBox(simplified.flatMap((r) => r.parts));
        const rawWidth = rawBox.maxX - rawBox.minX;
        const rawHeight = rawBox.maxY - rawBox.minY;
        const scale = CONTENT_WIDTH / rawWidth;
        const contentHeight = rawHeight * scale;
        const padX = CONTENT_WIDTH * PADDING;
        const padY = contentHeight * PADDING;

        const transform = (x, y) => [
            round1((x - rawBox.minX) * scale + padX),
            round1((rawBox.maxY - y) * scale + padY)
        ];

        let totalChars = 0;
        const mapped = simplified.map((region) => {
            const parts = mapParts(region.parts, transform);
            const d = partsToPath(parts);
            totalChars += d.length;
            return { target: region.target, parts, d };
        });

        log(
            'допуск', tolerance,
            '| точек:', mapped.reduce((sum, r) => sum + countPoints(r.parts), 0),
            '| path:', totalChars, 'символов'
        );

        if (totalChars <= MAX_PATH_CHARS) {
            chosenTolerance = tolerance;
            chosen = { mapped, rawBox, scale, contentHeight, padX, padY, totalChars };
            break;
        }

        chosen = { mapped, rawBox, scale, contentHeight, padX, padY, totalChars };
    }

    if (!chosen) throw new Error('не удалось подготовить геометрию');

    const viewWidth = CONTENT_WIDTH + chosen.padX * 2;
    const viewHeight = chosen.contentHeight + chosen.padY * 2;
    const viewBox = [0, 0, round1(viewWidth), round1(viewHeight)].join(' ');

    const data = chosen.mapped.map((region) => {
        // chosen.mapped уже переведён в SVG-координаты, поэтому
        // центроид считаем прямо в них (повторно transform не применяем).
        const centroid = regionCentroid(region.parts);
        if (!centroid) throw new Error('не удалось вычислить центроид: ' + region.target.name);
        const cx = round1(centroid[0]);
        const cy = round1(centroid[1]);

        const labelWidth = region.target.label.length * LABEL_FONT * 0.56;
        let anchor = 'middle';
        let lx = cx;
        let ly = cy - 18;

        if (cy - 18 < 14) {
            ly = cy + 34;
        }
        if (cx - labelWidth / 2 < 10) {
            anchor = 'start';
            lx = cx + 14;
            ly = cy + 7;
        } else if (cx + labelWidth / 2 > viewWidth - 10) {
            anchor = 'end';
            lx = cx - 14;
            ly = cy + 7;
        }

        return {
            id: region.target.id,
            name: region.target.name,
            label: region.target.label,
            cx,
            cy,
            lx: round1(lx),
            ly: round1(ly),
            anchor,
            d: region.d
        };
    });

    const totalChars = data.reduce((sum, region) => sum + region.d.length, 0);
    const totalPoints = data.reduce(
        (sum, region) => sum + countPoints(partsFromPath(region.d)),
        0
    );

    log('выбранный допуск:', chosenTolerance);
    log('path-данные:', totalChars, 'символов,', totalPoints, 'точек');
    log('viewBox:', viewBox);
    data.forEach((region) => {
        log(region.id, '| центроид:', region.cx + ',' + region.cy,
            '| подпись:', region.lx + ',' + region.ly, region.anchor);
    });

    injectIntoMapJs(data, viewBox);
    patchIndexHtml(viewBox);
    patchCss(viewWidth, viewHeight);

    log('готово: js/map.js, index.html и css/style.css обновлены');
}

function countPoints(parts) {
    let count = 0;
    parts.forEach((part) => part.forEach((ring) => { count += ring.length; }));
    return count;
}

// Нужно только для статистики — путь уже собран, восстанавливаем
// количество точек простым подсчётом координатных пар.
function partsFromPath(d) {
    const pairs = d.match(/-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?/g) || [];
    return [[pairs.map((pair) => pair.split(',').map(Number))]];
}

/* ---------- Встраивание в файлы проекта ---------- */

function injectIntoMapJs(data, viewBox) {
    const file = path.join(ROOT, 'js', 'map.js');
    let source = fs.readFileSync(file, 'utf8');

    const json = JSON.stringify(data, null, 2)
        .replace(/"([^"]+)":/g, '$1:')
        .replace(/"/g, "'");

    const dataBlock =
        '/* __REGIONS_DATA_START__ */[\n' +
        json
            .slice(1, -1)
            .split('\n')
            .map((line) => (line ? '    ' + line : line))
            .join('\n') +
        '\n]/* __REGIONS_DATA_END__ */';

    const vbBlock = '/* __VIEWBOX_START__ */\'' + viewBox + '\'/* __VIEWBOX_END__ */';

    if (!/\/\* __REGIONS_DATA_START__ \*\/[\s\S]*?\/\* __REGIONS_DATA_END__ \*\//.test(source)) {
        throw new Error('в js/map.js не найдены маркеры __REGIONS_DATA_START__/__REGIONS_DATA_END__');
    }
    if (!/\/\* __VIEWBOX_START__ \*\/[\s\S]*?\/\* __VIEWBOX_END__ \*\//.test(source)) {
        throw new Error('в js/map.js не найдены маркеры __VIEWBOX_START__/__VIEWBOX_END__');
    }

    source = source.replace(
        /\/\* __REGIONS_DATA_START__ \*\/[\s\S]*?\/\* __REGIONS_DATA_END__ \*\//,
        dataBlock
    );
    source = source.replace(
        /\/\* __VIEWBOX_START__ \*\/[\s\S]*?\/\* __VIEWBOX_END__ \*\//,
        vbBlock
    );

    fs.writeFileSync(file, source);
}

function patchIndexHtml(viewBox) {
    const file = path.join(ROOT, 'index.html');
    let html = fs.readFileSync(file, 'utf8');

    if (!/id="map-svg"\s+viewBox="[^"]*"/.test(html)) {
        throw new Error('в index.html не найден svg#map-svg с viewBox');
    }

    html = html.replace(
        /(id="map-svg"\s+viewBox=")[^"]*(")/,
        '$1' + viewBox + '$2'
    );

    fs.writeFileSync(file, html);
}

function patchCss(width, height) {
    const file = path.join(ROOT, 'css', 'style.css');
    let css = fs.readFileSync(file, 'utf8');

    if (!/\/\* MAP_ASPECT_START \*\/[\s\S]*?\/\* MAP_ASPECT_END \*\//.test(css)) {
        throw new Error('в css/style.css не найдены маркеры MAP_ASPECT_START/END');
    }

    const ratio = (Math.round((width / height) * 10000) / 10000).toString();

    css = css.replace(
        /\/\* MAP_ASPECT_START \*\/[\s\S]*?\/\* MAP_ASPECT_END \*\//,
        '/* MAP_ASPECT_START */\n    aspect-ratio: ' + ratio + ';\n    /* MAP_ASPECT_END */'
    );

    fs.writeFileSync(file, css);
}

main().catch((error) => {
    console.error('[map-build] ОШИБКА:', error.message);
    process.exitCode = 1;
});
