// Замена органических SVG-контуров на аккуратную стилизованную схему:
// - прямые чистые границы, у соседних регионов общие границы совпадают
//   точь-в-точь (нет щелей и наложений)
// - 10-12 точек на регион вместо 100+ — отрисовка мгновенная
const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const start = html.indexOf('<g id="regions-layer">');
const svgEnd = html.indexOf('</svg>', start);
if (start === -1 || svgEnd === -1) {
    console.error('Не найден блок карты');
    process.exit(1);
}

const newLayer = `<g id="regions-layer">
                            <!-- Херсонская область (юго-запад) -->
                            <g class="map-region-group" data-id="kher" tabindex="0" role="button" aria-label="Херсонская область" title="Херсонская область">
                                <path class="region-shape" d="M300,530L350,505L420,490L458,490L460,530L490,575L470,610L430,625L370,618L330,600L285,570Z"/>
                                <circle class="city-marker" cx="395" cy="595" r="7"/>
                                <g class="region-pin">
                                    <rect x="310" y="560" width="118" height="19" rx="9.5"/>
                                    <text x="369" y="573.5">4 · Херсонская</text>
                                </g>
                            </g>

                            <!-- Запорожская область (запад, над Херсонской) -->
                            <g class="map-region-group" data-id="zap" tabindex="0" role="button" aria-label="Запорожская область" title="Запорожская область">
                                <path class="region-shape" d="M475,460L520,448L562,425L555,480L565,535L540,570L490,575L460,530L458,490Z"/>
                                <circle class="city-marker" cx="525" cy="545" r="7"/>
                                <g class="region-pin">
                                    <rect x="460" y="495" width="100" height="19" rx="9.5"/>
                                    <text x="510" y="508.5">3 · Запорожская</text>
                                </g>
                            </g>

                            <!-- ДНР (центр) -->
                            <g class="map-region-group active" data-id="dpr" tabindex="0" role="button" aria-label="Донецкая Народная Республика" title="Донецкая Народная Республика">
                                <path class="region-shape" d="M618,340L625,395L645,455L690,465L665,520L610,555L565,535L555,480L562,425L585,370Z"/>
                                <circle class="city-marker" cx="618" cy="455" r="7"/>
                                <g class="region-pin">
                                    <rect x="560" y="470" width="58" height="19" rx="9.5"/>
                                    <text x="589" y="483.5">1 · ДНР</text>
                                </g>
                            </g>

                            <!-- ЛНР (северо-восток) -->
                            <g class="map-region-group" data-id="lpr" tabindex="0" role="button" aria-label="Луганская Народная Республика" title="Луганская Народная Республика">
                                <path class="region-shape" d="M630,300L720,300L750,350L740,430L690,465L645,455L625,395L618,340Z"/>
                                <circle class="city-marker" cx="700" cy="390" r="7"/>
                                <g class="region-pin">
                                    <rect x="668" y="370" width="58" height="19" rx="9.5"/>
                                    <text x="697" y="383.5">2 · ЛНР</text>
                                </g>
                            </g>
                        </g>
                    `;

html = html.slice(0, start) + newLayer + html.slice(svgEnd);
fs.writeFileSync(htmlPath, html, 'utf8');
console.log('Карта перерисована. Строк:', html.split('\n').length);
