import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterIncidents,
  findDistrictCoordinates,
  maskPhoneNumber,
  matchRelevantLegalDocs,
  projectCoordinatesToSvg,
} from './caseLogic';
import { SEED_INCIDENTS, SEED_LEGAL_DOCUMENTS } from '../data/legalSeed';
import { UZBEKISTAN_REGIONS } from '../data/uzbekistanRegions';

test('all 14 Uzbekistan administrative regions include full districts and 9,000+ MFYs', () => {
  assert.equal(UZBEKISTAN_REGIONS.length, 14);
  let totalDistricts = 0;
  let totalMfys = 0;
  for (const region of UZBEKISTAN_REGIONS) {
    assert.ok(region.districts.length > 0, `${region.name} should have districts`);
    totalDistricts += region.districts.length;
    for (const district of region.districts) {
      assert.ok(district.mfys.length > 0, `${district.name} should have MFYs`);
      totalMfys += district.mfys.length;
    }
  }
  assert.ok(totalDistricts >= 200, `Expected >= 200 districts, got ${totalDistricts}`);
  assert.ok(totalMfys >= 9000, `Expected >= 9000 MFYs, got ${totalMfys}`);
});

test('projectCoordinatesToSvg maps Tashkent east of Nukus and inside canvas bounds', () => {
  const nukus = projectCoordinatesToSvg(42.4619, 59.6166);
  const tashkent = projectCoordinatesToSvg(41.2995, 69.2401);
  assert.ok(tashkent.x > nukus.x, 'Tashkent should be further east (higher X) than Nukus');
  assert.ok(nukus.x >= 50 && nukus.x <= 950);
  assert.ok(tashkent.y >= 85 && tashkent.y <= 565);
});

test('findDistrictCoordinates falls back cleanly and returns valid coordinates', () => {
  const chilonzor = findDistrictCoordinates('toshkent_sh', 'Chilonzor tumani');
  assert.ok(chilonzor);
  assert.equal(chilonzor.lat, 41.275);
  const unknown = findDistrictCoordinates('toshkent_sh', 'Nonexistent');
  assert.ok(unknown);
  assert.equal(unknown.lat, 41.2995);
});

test('filterIncidents filters by region, status, and search query', () => {
  const tashkentOnly = filterIncidents(SEED_INCIDENTS, { regionId: 'toshkent_sh' });
  assert.equal(tashkentOnly.length, 1);
  assert.equal(tashkentOnly[0].id, 'inc-1001');

  const respondedOnly = filterIncidents(SEED_INCIDENTS, { status: 'responded' });
  assert.equal(respondedOnly.length, 1);
  assert.equal(respondedOnly[0].id, 'inc-1003');

  const searchHit = filterIncidents(SEED_INCIDENTS, { search: 'Registon' });
  assert.equal(searchHit.length, 1);
  assert.equal(searchHit[0].id, 'inc-1002');
});

test('matchRelevantLegalDocs includes official lex.uz codes and ranks fraud and cybercrime articles accurately', () => {
  assert.ok(
    SEED_LEGAL_DOCUMENTS.length >= 120,
    `Expected >= 120 legal documents from lex.uz, got ${SEED_LEGAL_DOCUMENTS.length}`
  );
  const codeTypes = new Set(SEED_LEGAL_DOCUMENTS.map((d) => d.codeType));
  assert.ok(codeTypes.has('Konstitutsiya'));
  assert.ok(codeTypes.has('Jinoyat kodeksi'));
  assert.ok(codeTypes.has('MJtK'));
  assert.ok(codeTypes.has('Fuqarolik kodeksi'));
  assert.ok(codeTypes.has('Boshqa adabiyot'));

  const fraudMatched = matchRelevantLegalDocs(
    SEED_LEGAL_DOCUMENTS,
    "Firibgarlik yo'li bilan karta orqali pul o'zlashtirdi",
    3
  );
  assert.equal(fraudMatched.length, 3);
  assert.ok(fraudMatched.some((d) => d.articleRef.includes('168')));

  const cyberMatched = matchRelevantLegalDocs(
    SEED_LEGAL_DOCUMENTS,
    "Kompyuter axborotidan ruxsatsiz foydalanib tizimni buzdi",
    4
  );
  assert.ok(cyberMatched.some((d) => d.articleRef.includes('278-2')));
});

test('maskPhoneNumber protects middle digits', () => {
  assert.equal(maskPhoneNumber('+998 90 123 45 67'), '+99890 ••• 4567');
});

