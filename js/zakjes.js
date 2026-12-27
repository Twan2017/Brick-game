// Echte aantallen genummerde zakjes, zoals gemeld in recensies en op bricksperbag.com en brickbaginventory.com.
const BEKEND = '10294:46 10307:74 75192:17 75252:19 75375:11 60505:9 76463:8 45203:7 21318:19 10350:20 75419:81 71043:37 42206:10 10356:30 10270:8 75646:16 75453:14 10344:2 21589:7 10365:22 10255:6 75367:48 75331:36 42100:6 60502:11 77092:23 76419:22 75455:15 75454:12 76269:39 21369:12 21333:9 21166:2 10349:4 43031:10 21370:10 42172:23 10278:14 10343:2 77256:5 10342:6 910008:22 76968:25 21372:12 75409:23 21054:5 75457:54 40811:4 10354:15 75337:6 21373:35 42621:9 60408:9 76785:9 76266:7 60444:6 60472:8 75583:7 72036:8 77057:10 77006:7 42691:9 76403:7 41731:7 60437:7 76422:10 41838:15 42620:10 41756:7 75638:8 76347:5 72154:19'
  .split(' ').reduce((m, x) => { const [n, z] = x.split(':'); return m.set(n + '-1', +z); }, new Map());
export const zakjesBekend = num => BEKEND.has(num);
// Voor andere sets een schatting: nieuwe sets hebben meer, kleinere zakjes dan oude.
export function zakjes(num, jaar, stenen) {
  const per = jaar >= 2020 ? 95 + Math.min(80, stenen / 45) : jaar >= 2009 ? 150 + Math.min(300, stenen / 14) : 150;
  return Math.max(1, Math.min(stenen, BEKEND.get(num) ?? Math.round(stenen / per)));
}
