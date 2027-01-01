// Audi's US VIN submission lists both engine ratings in hp on page 5.
const audi2024 = 'https://vpic.nhtsa.dot.gov/mid/home/displayfile/fe3d103e-734d-4e10-9153-ca9ec4e88a23#page=5'

export const europe = {
  taycanct: {
    body:'wagon', seats:4, drive:'AWD', fuel:'ev', batteryKWh:93.4,
    engine:'Dual permanent-magnet synchronous motors', transmission:'dualAxle',
    range:202, mpge:[74,73,73], torqueNm:1050, wheelbaseMm:2904,
    sources:[
      'https://www.fueleconomy.gov/feg/Find.do?action=sbs&id=44796',
      'https://newsroom.porsche.com/dam/jcr%3A45d11b14-60b6-47ef-bf12-adef0623bad4/PM_Taycan_CT_EN.pdf#page=19',
      'https://newsroom.porsche.com/en_US/products/taycan/battery-18557.html',
    ],
  },
  // 2023 Competition package with the 617 hp calibration.
  f90: {
    body: 'sedan', seats: 5, drive: 'AWD', fuel: 'gas',
    engine: '4.4 L twin-turbo V8', transmission: 'automatic', speeds: 8,
    hp: 617, torque: 553, mpg: [15, 21, 17],
    sources: [
      'https://newsroom.bmwgroup.com/americas/the-new-2021-bmw-m5-sedan/',
      'https://www.caranddriver.com/bmw/m5-2023',
      'https://www.fueleconomy.gov/feg/Find.do?action=sbs&id=45523',
    ],
  },
  // 2025 sedan. EPA lists 0-25 miles all-electric and 27 miles blended.
  g90: {
    body: 'sedan', seats: 5, drive: 'AWD', fuel: 'phev',
    engine: '4.4 L twin-turbo V8 + motor', transmission: 'automatic', speeds: 8,
    hp: 717, torque: 738, mpg: [12, 17, 14], mpge: [45, 57, 50], range: 25,
    sources: [
      'https://newsroom.bmwgroup.com/americas/the-all-new-2025-bmw-m5/',
      'https://www.edmunds.com/bmw/m5/2025/sedan/features-specs/',
      'https://www.fueleconomy.gov/feg/Find.do?action=sbs&id=49006',
    ],
  },
  // Production figures describe the F96. The interactive powertrain
  // retains the original 48 V demonstration and its mild-hybrid modes.
  x6: {
    body:'coupeSuv', seats:5, drive:'AWD', fuel:'mild', productionFuel:'gas',
    engine:'4.4 L twin-turbo V8', transmission:'automatic', speeds:8,
    hp:617, torque:553, mpg:[13,18,15],
    sources:[
      'https://www.press.bmwgroup.com/usa/article/attachment/T0301383EN_US/439125#page=1',
      'https://www.fueleconomy.gov/feg/Find.do?action=sbs&id=44331',
    ],
  },
  // 2024 rear-drive Competition sedan.
  m3: {
    body: 'sedan', seats: 5, drive: 'RWD', fuel: 'gas',
    engine: '3.0 L twin-turbo I6', transmission: 'automatic', speeds: 8,
    hp: 503, torque: 479, mpg: [16, 23, 19],
    sources: [
      'https://newsroom.bmwgroup.com/americas/the-new-2021-bmw-m3-sedan-and-m4-coupe/',
      'https://www.caranddriver.com/bmw/m3-2024',
      'https://www.fueleconomy.gov/feg/Find.do?action=sbs&id=46659',
    ],
  },
  rs3: {
    body: 'sedan', seats: 5, drive: 'AWD', fuel: 'gas',
    engine: '2.5 L turbo I5', transmission: 'dct', speeds: 7,
    hp: 401, torque: 369, mpg: [19, 29, 23],
    sources: [
      audi2024,
      'https://www.caranddriver.com/audi/rs3/specs/2024/audi_rs3_audi-rs3_2024',
      'https://www.fueleconomy.gov/feg/Find.do?action=sbs&id=46638',
    ],
  },
  // EPA rates the five-door Sportback separately from the coupe.
  rs5: {
    body: 'coupe', seats: 4, drive: 'AWD', fuel: 'gas',
    engine: '2.9 L twin-turbo V6', transmission: 'automatic', speeds: 8,
    hp: 444, torque: 442, mpg: [18, 25, 21],
    sources: [
      audi2024,
      'https://www.caranddriver.com/audi/rs5/specs',
      'https://www.fueleconomy.gov/feg/noframes/46640.shtml',
    ],
  },
}
