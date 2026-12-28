// Downloads the official timetable files into raw/, for the scripts that rebuild the app's data.
// node getdata.js            everything
// node getdata.js bus path   only these
// Names: sub path path-old lirr mnr njt ferry bus acc bike exits land
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAW = path.join(__dirname, '..', 'raw'), S3 = 'https://rrgtfsfeeds.s3.amazonaws.com/', NJT = 'https://content.njtransit.com/';
const ZIP = {
  sub: S3 + 'gtfs_subway.zip', path: 'https://www.panynj.gov/content/dam/path/gtfs/PATH_GTFS.zip', lirr: S3 + 'gtfslirr.zip', mnr: S3 + 'gtfsmnr.zip',
  njt: 'https://www.njtransit.com/rail_data.zip', ferry: 'https://nycferry.connexionz.net/rtt/public/resource/gtfs.zip',
  'bus/m': S3 + 'gtfs_m.zip', 'bus/bx': S3 + 'gtfs_bx.zip', 'bus/b': S3 + 'gtfs_b.zip', 'bus/q': S3 + 'gtfs_q.zip', 'bus/si': S3 + 'gtfs_si.zip', 'bus/busco': S3 + 'gtfs_busco.zip', 'bus/njt': 'https://www.njtransit.com/bus_data.zip',
};
const FILE = {
  'acc/nyct_ene_equipments.json': 'https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fnyct_ene_equipments.json',
  'bike/info.json': 'https://gbfs.lyft.com/gbfs/2.3/bkn/en/station_information.json',
  'exits/exits.json': 'https://data.ny.gov/resource/i9wp-a4ja.json?$limit=5000',
  'exits/stations.json': 'https://data.ny.gov/resource/39hk-dx4f.json?$limit=2000',
  'land/land.json': 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_land.geojson',
};
const want = process.argv.slice(2), on = k => !want.length || want.includes(k) || want.includes(k.split('/')[0]);
const unpack = (zip, dir) => { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); process.platform === 'win32' ? execFileSync('tar', ['-xf', zip, '-C', dir]) : execFileSync('unzip', ['-qo', zip, '-d', dir]); };
async function get(url, to) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }); if (!r.ok) throw Error(`${r.status} ${url}`);
  fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, Buffer.from(await r.arrayBuffer()));
}
(async () => {
  let bad = 0; const step = async (k, f) => { if (on(k)) try { await f(); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + ': ' + e.message); } };
  for (const [k, u] of Object.entries(ZIP)) await step(k, async () => { const z = path.join(RAW, k + '.zip'); await get(u, z); unpack(z, path.join(RAW, k)); });
  await step('path-old', async () => unpack(path.join(__dirname, 'data', 'PATH_GTFS-2026-08-old.zip'), path.join(RAW, 'path-old')));
  for (const [k, u] of Object.entries(FILE)) await step(k, () => get(u, path.join(RAW, k)));
  process.exitCode = bad ? 1 : 0;
})();
