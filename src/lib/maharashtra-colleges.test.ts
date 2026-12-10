import test from 'node:test';
import assert from 'node:assert/strict';
import { colleges } from './data';
import {
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_REGIONS,
  buildFallbackCollegeProfile,
  inferRegionFromLocation,
  mergeCollegesCatalog,
  searchMaharashtraColleges,
} from './maharashtra-colleges';

test('statewide Maharashtra directory covers all 6 DTE regions and all 36 districts', () => {
  const coveredRegions = new Set(colleges.map((c) => c.region));
  for (const region of MAHARASHTRA_REGIONS) {
    assert.ok(coveredRegions.has(region), `Missing DTE region: ${region}`);
  }

  const coveredDistricts = new Set(colleges.map((c) => c.district));
  for (const district of MAHARASHTRA_DISTRICTS) {
    assert.ok(coveredDistricts.has(district), `Missing Maharashtra district: ${district}`);
  }

  const ids = new Set(colleges.map((c) => c.id));
  assert.equal(ids.size, colleges.length, 'College IDs must be unique');
  assert.ok(colleges.length >= 90, `Expected at least 90 curated Maharashtra colleges, got ${colleges.length}`);
});

test('searchMaharashtraColleges matches DTE codes, districts, universities, and renamed city aliases', () => {
  const byDte = searchMaharashtraColleges(colleges, { query: '6006' });
  assert.ok(byDte.some((c) => c.id === 'coep'), 'DTE 6006 should match COEP');

  const byOldCityName = searchMaharashtraColleges(colleges, { query: 'Aurangabad' });
  assert.ok(
    byOldCityName.some((c) => c.district === 'Chhatrapati Sambhajinagar'),
    'Searching Aurangabad should match Chhatrapati Sambhajinagar colleges'
  );

  const byAhmednagar = searchMaharashtraColleges(colleges, { query: 'Ahmednagar' });
  assert.ok(
    byAhmednagar.some((c) => c.district === 'Ahilyanagar'),
    'Searching Ahmednagar should match Ahilyanagar colleges'
  );

  const byOsmanabad = searchMaharashtraColleges(colleges, { query: 'Osmanabad' });
  assert.ok(
    byOsmanabad.some((c) => c.district === 'Dharashiv'),
    'Searching Osmanabad should match Dharashiv colleges'
  );

  const byDbatu = searchMaharashtraColleges(colleges, { university: 'DBATU' });
  assert.ok(byDbatu.length >= 10, 'DBATU filter should return affiliated colleges');

  const byAmravatiRegion = searchMaharashtraColleges(colleges, { region: 'Amravati' });
  assert.ok(byAmravatiRegion.every((c) => c.region === 'Amravati'));
  assert.ok(byAmravatiRegion.length >= 6);
});

test('mergeCollegesCatalog combines Supabase rows, curated directory, and custom looked-up colleges without losing coverage', () => {
  const supabaseSubset = colleges.slice(0, 5).map((c) => ({
    ...c,
    dteCode: undefined,
    region: undefined,
    district: undefined,
    university: undefined,
  }));
  const custom = buildFallbackCollegeProfile({
    query: 'G. H. Raisoni College of Engineering and Management, Jalgaon',
    district: 'Jalgaon',
    dteCode: '5152',
  });
  const merged = mergeCollegesCatalog(supabaseSubset, colleges, [custom]);

  assert.equal(merged.length, colleges.length + 1);
  const coep = merged.find((c) => c.id === 'coep');
  assert.equal(coep?.dteCode, '6006');
  assert.equal(coep?.region, 'Pune');

  const added = merged.find((c) => c.id === custom.id);
  assert.ok(added);
  assert.equal(added?.district, 'Jalgaon');
  assert.equal(added?.region, 'Nashik');
  assert.equal(added?.dteCode, '5152');
});

test('inferRegionFromLocation resolves towns and districts across Maharashtra accurately', () => {
  assert.equal(inferRegionFromLocation('Ratnagiri'), 'Mumbai');
  assert.equal(inferRegionFromLocation('Shegaon'), 'Amravati');
  assert.equal(inferRegionFromLocation('Kopargaon'), 'Nashik');
  assert.equal(inferRegionFromLocation('Gadchiroli'), 'Nagpur');
  assert.equal(inferRegionFromLocation('Nanded'), 'Chhatrapati Sambhajinagar');
  assert.equal(inferRegionFromLocation('Ichalkaranji'), 'Pune');
});
