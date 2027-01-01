import {additions} from './additions.js'

// 2024 US configurations. Dimensions, bore and stroke in mm, torque in lb-ft.
// See docs/directory-references.md for measurement definitions and sources.
export const vehicles = {
  civic: {
    make: 'Honda', name: 'Honda Civic', year: 2024, trim: 'LX', kind: 'sedan',
    length: 4673.6, width: 1800.86, height: 1414.78, wheelbase: 2735.58, frontTrack: 1546.86, rearTrack: 1574.8, clearance: null,
    split: (18+1920.02*943/1905)/1938.02, // FE2 test body and bracket estimate in 13-civic.md.
    tire: '215/55R16', drive: 'FWD', engine: '2.0L I4', cc: 1996, bore: 86, stroke: 85.9, hp: 158, torque: 138,
    transmission: 'CVT', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 5, mpg: [31,40,35],
    sources: [
      'https://hondanews.com/en-US/releases/release-5003aaa39c009393f5d06d620f091c7d-2024-honda-civic-sedan-specifications-features',
      'https://hondanews.com/en-US/releases/release-5003aaa39c009393f5d06d620f08fa05-2024-honda-civic-sedan-pricing-and-epa-ratings',
    ],
  },
  accord: {
    make: 'Honda', name: 'Honda Accord', year: 2024, trim: 'LX', kind: 'sedan',
    length: 4970.78, width: 1861.82, height: 1450.34, wheelbase: 2829.56, frontTrack: 1600.2, rearTrack: 1620.52, clearance: 134.62,
    split: 1015/2145, // CY2 overhang ratio applied to US LX length. See docs/references/12-accord.md.
    tire: '225/50R17', drive: 'FWD', engine: '1.5L turbo I4', cc: 1498, bore: 73, stroke: 89.5, hp: 192, torque: 192,
    transmission: 'CVT', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 5, mpg: [29,37,32],
    sources: [
      'https://hondanews.com/en-US/honda-automobiles/releases/release-e888887b6471c0aba407829ba719f11e-2024-honda-accord-specifications-features',
      'https://www.caranddriver.com/honda/accord/specs/2024/honda_accord_honda-accord_2024',
    ],
  },
  corolla: {
    make: 'Toyota', name: 'Toyota Corolla', year: 2020, trim: 'SE', kind: 'sedan',
    length: 4636, width: 1781, height: 1435, wheelbase: 2700, frontTrack: 1532, rearTrack: 1549, clearance: 135,
    tire: '225/40R18', drive: 'FWD', engine: '2.0L I4', cc: 1987, bore: 80.5, stroke: 97.6, hp: 169, torque: 151,
    transmission: 'CVT', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 5, mpg: [31,40,34],
    sources: [
      'https://www.toyota.com/content/dam/toyota/brochures/pdf/2020/corolla_ebrochure.pdf',
      'https://pressroom.toyota.com/driving-and-design-highlight-the-all-new-2020-toyota-corolla/',
      'https://pressroom.toyota.com/all-new-2020-toyota-corolla-ready-to-rock-the-sedan-world/',
    ],
  },
  altima: {
    make: 'Nissan', name: 'Nissan Altima', year: 2024, trim: 'S', kind: 'sedan',
    length: 4900, width: 1852, height: 1440, wheelbase: 2824, frontTrack: 1615, rearTrack: 1615, clearance: 124,
    tire: '215/60R16', drive: 'FWD', engine: '2.5L I4', cc: 2488, bore: 89, stroke: 100, hp: 188, torque: 180,
    transmission: 'CVT', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 5, mpg: [27,39,32],
    sources: [
      'https://usa.nissannews.com/en-US/releases/2024-nissan-altima-specifications',
      'https://www.kbb.com/nissan/altima/2024/2-5-s-sedan-4d/',
    ],
  },
  sentra: {
    make: 'Nissan', name: 'Nissan Sentra', year: 2024, trim: 'S', kind: 'sedan',
    length: 4646, width: 1816, height: 1445, wheelbase: 2708, frontTrack: 1588, rearTrack: 1585, clearance: 119,
    tire: '205/60R16', drive: 'FWD', engine: '2.0L I4', cc: 1997, bore: 84, stroke: 90.1, hp: 149, torque: 146,
    transmission: 'CVT', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 5, mpg: [30,40,34],
    sources: [
      'https://usa.nissannews.com/en-US/releases/2024-nissan-sentra-specifications',
      'https://www.nissanusa.com/content/dam/Nissan/us/vehicle-brochures/2024/2024-nissan-sentra-brochure-en.pdf',
    ],
  },
  elantra: {
    make: 'Hyundai', name: 'Hyundai Elantra', year: 2024, trim: 'SE', kind: 'sedan', cockpit: true,
    length: 4710, width: 1825, height: 1415, wheelbase: 2720, frontTrack: 1593, rearTrack: 1604, clearance: 135,
    tire: '195/65R15', drive: 'FWD', engine: '2.0L I4', cc: 1999, bore: 81, stroke: 97, hp: 147, torque: 132,
    transmission: 'CVT', frontSuspension: 'MacPherson', rearSuspension: 'Torsion beam', seats: 5, mpg: [32,41,36],
    sources: [
      'https://ownersmanual.hyundai.com/full_webhelp/CN7/2024/en_US/id70d45014823.html',
      'https://cdn.dealereprocess.org/cdn/servicemanuals/hyundai/2024-elantra.pdf',
      'https://www.new-cars.com/hyundai/elantra/2024/specs.html',
      'https://www.caranddriver.com/hyundai/elantra/specs/2024/hyundai_elantra_hyundai-elantra_2024',
    ],
  },
  mazda3: {
    make: 'Mazda', name: 'Mazda 3', year: 2024, trim: '2.5 S', kind: 'sedan',
    length: 4662, width: 1797, height: 1445, wheelbase: 2726, frontTrack: 1568, rearTrack: 1581, clearance: 140,
    tire: '205/60R16', drive: 'FWD', engine: '2.5L I4', cc: 2488, bore: 89, stroke: 100, hp: 191, torque: 186,
    transmission: '6-speed automatic', frontSuspension: 'MacPherson', rearSuspension: 'Torsion beam', seats: 5, mpg: [28,37,31],
    sources: [
      'https://filecache.mediaroom.com/mr5mr_mazdausa2/223264/download/2024%20Mazda3%20Spec%20Deck.pdf',
      'https://www.mazdausa.com/static/manuals/2024/mazda3/contents/70071100.html',
      'https://www.caranddriver.com/mazda/mazda-3/specs/2024/mazda_mazda-3_mazda-3-sedan_2024',
    ],
  },
  rogue: {
    make: 'Nissan', name: 'Nissan Rogue', year: 2024, trim: 'S', kind: 'suv',
    length: 4648, width: 1839, height: 1689, wheelbase: 2705, frontTrack: 1585, rearTrack: 1590, clearance: 208,
    tire: '235/65R17', drive: 'FWD', engine: '1.5L turbo I3', cc: 1498, bore: 84, stroke: null, hp: 201, torque: 225,
    transmission: 'CVT', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 5, mpg: [30,37,33],
    sources: [
      'https://usa.nissannews.com/en-US/releases/2024-nissan-rogue-specifications',
      'https://usa.nissannews.com/en-US/releases/2024-nissan-rogue-press-kit',
      'https://www.fueleconomy.gov/feg/noframes/47633.shtml',
    ],
  },
  tucson: {
    cockpit: true,
    make: 'Hyundai', name: 'Hyundai Tucson', year: 2024, trim: 'SE', kind: 'suv',
    length: 4630, width: 1865, height: 1665, wheelbase: 2755, frontTrack: 1620, rearTrack: 1627, clearance: 180,
    tire: '235/65R17', drive: 'FWD', engine: '2.5L I4', cc: 2497, bore: 88.5, stroke: 101.5, hp: 187, torque: 178,
    transmission: '8-speed automatic', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 5, mpg: [25,32,28],
    sources: [
      'https://www.caranddriver.com/hyundai/tucson/specs/2024/hyundai_tucson_hyundai-tucson_2024',
      'https://ownersmanual.hyundai.com/manual/TUCSON?content=pdfDownload&countryCode=B28&langCode=en_US&projCode=NX4a&year=2024',
      'https://cdn.dealereprocess.org/cdn/servicemanuals/hyundai/ca/2024-tucson.pdf',
      'https://www.new-cars.com/hyundai/tucson/2024/specs.html',
    ],
  },
  sportage: {
    make: 'Kia', name: 'Kia Sportage', year: 2024, trim: 'LX', kind: 'suv',
    length: 4660, width: 1865, height: 1660, wheelbase: 2755, frontTrack: 1620, rearTrack: 1627, clearance: 180,
    tire: '235/65R17', drive: 'FWD', engine: '2.5L I4', cc: 2497, bore: 88.5, stroke: 101.5, hp: 187, torque: 178,
    transmission: '8-speed automatic', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 5, mpg: [25,33,28],
    sources: [
      'https://www.kiamedia.com/us/en/models/sportage/2024/specifications',
      'https://cdn.dealereprocess.org/cdn/servicemanuals/kia/2024-sportage.pdf',
      'https://www.caranddriver.com/kia/sportage/specs/2024/kia_sportage_kia-sportage_2024',
    ],
  },
  cx5: {
    make: 'Mazda', name: 'Mazda CX-5', year: 2024, trim: '2.5 S Select', kind: 'suv',
    length: 4575, width: 1845, height: 1675, wheelbase: 2698, frontTrack: 1596, rearTrack: 1596, clearance: 193,
    tire: '225/65R17', drive: 'AWD', engine: '2.5L I4', cc: 2488, bore: 89, stroke: 100, hp: 187, torque: 185,
    transmission: '6-speed automatic', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 5, mpg: [26,31,28],
    sources: [
      'https://filecache.mediaroom.com/mr5mr_mazdausa2/223242/download/24MY%20CX5%20Spec%20Deck%20UPDATED%2010.6.23.pdf',
      'https://www.mazdausa.com/static/manuals/2024/cx-5/contents/10051200.html',
      'https://news.mazdausa.com/2023-08-01-2024-Mazda-CX-5-Pricing-and-Packaging',
      'https://www.fueleconomy.gov/feg/bymodel/2024_Mazda_CX-5.shtml',
    ],
  },
  cx50: {
    make: 'Mazda', name: 'Mazda CX-50', year: 2024, trim: '2.5 S Select', kind: 'suv',
    length: 4720, width: 1920, height: 1613, wheelbase: 2815, frontTrack: 1658, rearTrack: 1662, clearance: 211,
    tire: '225/65R17', drive: 'AWD', engine: '2.5L I4', cc: 2488, bore: 89, stroke: 100, hp: 187, torque: 186,
    transmission: '6-speed automatic', frontSuspension: 'MacPherson', rearSuspension: 'Torsion beam', seats: 5, mpg: [24,30,27],
    sources: [
      'https://filecache.mediaroom.com/mr5mr_mazdausa2/223265/download/2024_CX-50_Spec_Deck.pdf',
      'https://www.mazdausa.com/static/manuals/2024/cx-50/contents/10020105.html',
    ],
  },
  forester: {
    make: 'Subaru', name: 'Subaru Forester', year: 2024, trim: 'Base', kind: 'suv',
    length: 4641, width: 1816, height: 1715, wheelbase: 2670, frontTrack: 1565, rearTrack: 1570, clearance: 221,
    tire: '225/60R17', drive: 'AWD', engine: '2.5L boxer 4', cc: 2498, bore: 94, stroke: 90, hp: 182, torque: 176,
    transmission: 'CVT', frontSuspension: 'MacPherson', rearSuspension: 'Double wishbone', seats: 5, mpg: [26,33,29],
    sources: [
      'https://s3.amazonaws.com/subarumedia.iconicweb.com/mediasite/attachments/24MY_Forester_Specs_-_FINAL.pdf',
      'https://www.subaru.com/content/dam/subaru/downloads/pdf/brochures/2024/2024_Forester_Brochure_101023.pdf',
    ],
  },
  outback: {
    make: 'Subaru', name: 'Subaru Outback', year: 2024, trim: 'Base', kind: 'wagon',
    length: 4854, width: 1885, height: 1679, wheelbase: 2746, frontTrack: 1570, rearTrack: 1595, clearance: 221,
    tire: '225/65R17', drive: 'AWD', engine: '2.5L boxer 4', cc: 2498, bore: 94, stroke: 90, hp: 182, torque: 176,
    transmission: 'CVT', frontSuspension: 'MacPherson', rearSuspension: 'Double wishbone', seats: 5, mpg: [26,32,28],
    sources: [
      'https://s3.amazonaws.com/subarumedia.iconicweb.com/mediasite/attachments/24MY_Outback_Specs_-_FINAL.pdf',
      'https://www.subaru.com/content/dam/subaru/downloads/pdf/brochures/2024/MY24_Outback_Brochure.pdf',
    ],
  },
  highlander: {
    make: 'Toyota', name: 'Toyota Highlander', year: 2024, trim: 'LE', kind: 'suv',
    length: 4950, width: 1930, height: 1730, wheelbase: 2850, frontTrack: 1659, rearTrack: 1661, clearance: 203,
    tire: '235/65R18', drive: 'FWD', engine: '2.4L turbo I4', cc: 2393, bore: 87.5, stroke: 99.5, hp: 265, torque: 310,
    transmission: '8-speed automatic', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 8, mpg: [22,29,25],
    sources: [
      'https://www.toyota.com/content/dam/toyota/brochures/pdf/2024/highlander_ebrochure.pdf',
      'https://cdn.dealereprocess.org/cdn/servicemanuals/toyota/2024-highlander.pdf',
      'https://www.new-cars.com/toyota/highlander/2024/specs.html',
    ],
  },
  pilot: {
    make: 'Honda', name: 'Honda Pilot', year: 2024, trim: 'LX', kind: 'suv',
    length: 5077.46, width: 1993.9, height: 1803.4, wheelbase: 2890.52, frontTrack: 1714.5, rearTrack: 1722.12, clearance: 185.42, cockpit: true,
    tire: '255/60R18', drive: 'FWD', engine: '3.5L V6', cc: 3471, bore: 89, stroke: 93, hp: 285, torque: 262,
    transmission: '10-speed automatic', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 8, mpg: [19,27,22],
    sources: [
      'https://hondanews.com/en-US/honda-automobiles/releases/2024-honda-pilot-specifications-features',
      'https://hondanews.com/en-US/honda-automobiles/releases/release-5003aaa39c009393f5d06d620f070237-2024-honda-pilot-pricing-and-epa-ratings',
      'https://www.cars.com/research/honda-pilot-2024/specs/446276/',
    ],
  },
  telluride: {
    make: 'Kia', name: 'Kia Telluride', year: 2024, trim: 'LX', kind: 'suv',
    length: 5000, width: 1990, height: 1750, wheelbase: 2900, frontTrack: 1708, rearTrack: 1716, clearance: 203,
    tire: '245/60R18', drive: 'FWD', engine: '3.8L V6', cc: 3778, bore: 96, stroke: 87, hp: 291, torque: 262,
    transmission: '8-speed automatic', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 8, mpg: [20,26,22],
    sources: [
      'https://www.kiamedia.com/us/en/models/telluride/2024/specifications',
      'https://cdn.dealereprocess.org/cdn/servicemanuals/kia/2024-telluride.pdf',
      'https://www.caranddriver.com/kia/telluride/specs/2024/kia_telluride_kia-telluride_2024',
    ],
  },
  palisade: {
    make: 'Hyundai', name: 'Hyundai Palisade', year: 2024, trim: 'SE', kind: 'suv',
    length: 4995, width: 1975, height: 1750, wheelbase: 2900, frontTrack: 1708, rearTrack: 1716, clearance: 201, cockpit: true,
    tire: '245/60R18', drive: 'FWD', engine: '3.8L V6', cc: 3778, bore: 96, stroke: 87, hp: 291, torque: 262,
    transmission: '8-speed automatic', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 8, mpg: [19,26,22],
    sources: [
      'https://cdn.dealereprocess.org/cdn/servicemanuals/hyundai/2024-palisade.pdf',
      'https://www.caranddriver.com/hyundai/palisade/specs/2024/hyundai_palisade_hyundai-palisade_2024',
      'https://www.new-cars.com/hyundai/palisade/2024/specs.html',
    ],
  },
  explorer: {
    make: 'Ford', name: 'Ford Explorer', year: 2024, trim: 'Base', kind: 'suv',
    length: 5049.52, width: 2004.06, height: 1783.08, wheelbase: 3025.14, frontOverhang: 855.98,
    frontTrack: 1699.26, rearTrack: 1699.26, clearance: 208.28, mirrorWidth: 2268.22, foldedWidth: 2100.58,
    tire: '255/65R18', drive: 'RWD', engine: '2.3L turbo I4', cc: 2261, bore: 87.5, stroke: 94, hp: 300, torque: 310,
    transmission: '10-speed automatic', frontSuspension: 'MacPherson', rearSuspension: 'Multi-link', seats: 7, mpg: [21,28,24],
    sources: [
      'https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2024/order-guides/2024_Ford_Explorer_Order_Guide.pdf',
      'https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2022/specs/2022-Ford-Explorer-Technical-Specifications.pdf#page=3',
      'https://www.caranddriver.com/ford/explorer/specs/2024/ford_explorer_ford-explorer_2024',
      'https://www.fueleconomy.gov/feg/bymodel/2024_Ford_Explorer.shtml',
      'https://www.fordservicecontent.com/Ford_Content/vdirsnet/OwnerManual/Home/Content?ProcUid=G2226185&Uid=G2226177&buildtype=web&countryCode=USA&div=f&languageCode=en&userMarket=USA&vFilteringEnabled=False&variantid=10074',
      'https://fordauthority.com/fmc/ford-motor-company-engines/ford-ecoboost-family/ford-2-3l-ecoboost-engine/',
    ],
  },
  mustang: {
    make: 'Ford', name: 'Ford Mustang', year: 2024, trim: 'GT Fastback', kind: 'coupe',
    length: 4810.76, width: 1915.16, height: 1397, wheelbase: 2717.8, frontTrack: 1574.8, rearTrack: 1643.38, clearance: null,
    split: 128/280, // Estimated from the GT profile, docs/references/11-mustang.md
    tire: '255/45R18', drive: 'RWD', engine: '5.0L V8', cc: 5038, bore: 93, stroke: 92.7, hp: 480, torque: 415,
    transmission: '6-speed manual', frontSuspension: 'Double-ball-joint MacPherson', rearSuspension: 'Integral-link', seats: 4, mpg: [14,23,17],
    sources: [
      'https://media.ford.com/content/dam/fordmedia/North%20America/US/2022/09/14/2024-mustang-technical-specifications.pdf#page=2',
      'https://www.edmunds.com/ford/mustang/2024/trims/',
      'https://nd-mediagallery2-public-production.s3.amazonaws.com/d7ea3ba0405eb20b0925d087bedb3c13/24my_mustang_brochure_en.pdf',
      'https://www.fueleconomy.gov/feg/pdfs/guides/feg2024.pdf',
    ],
  },
  ...additions,
}
