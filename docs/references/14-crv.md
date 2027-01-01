# 14 · 2026 Honda CR-V Sport Touring Hybrid AWD · US RS6

## Factory specification

Use the rightmost column of [Honda US MY26][us] with [features by trim][trim]. The Sport Touring Hybrid has standard Real Time AWD, Berlina Black 19-inch wheels, gloss black roof rails and mirror caps with turn indicators, rain-sensing wipers, power moonroof, two chrome exhaust finishers, hands-free power liftgate, front and rear parking sensors, leather with orange stitching and a 12-speaker Bose system. Exclude TrailSport equipment, the gasoline turbo drivetrain and base-trim steel wheels.

| Datum | US factory | Metric |
| --- | --- | --- |
| Body length, width and AWD height | 184.8 / 73.5 / 66.5 in | 4,693.92 / 1,866.90 / 1,689.10 mm |
| Wheelbase | 106.3 in | 2,700.02 mm |
| Track front / rear, AWD | 63.3 / 63.9 in | 1,607.82 / 1,623.06 mm |
| Unladen ground clearance | 8.2 in | 208.28 mm |
| Approach / departure | Hybrid AWD | 16.1° / 21.3° |
| Wheel and tire | 19 in, 235/55 R19 101H | 482.6 mm rim, 741.1 mm nominal tire OD |
| Ventilated front / solid rear discs | 12.6 / 12.2 in | 320.04 / 309.88 mm |
| Stabilizers front / rear | Hybrid AWD | 26.6 / 13.0 mm |
| Steering | EPS 12.3:1, 2.4 turns | 37.0 ft turning diameter |
| Curb mass and distribution | 3,926 lb | 58% front, 42% rear |

The displayed precision follows the inch conversion. Tire radius uses the nominal unloaded tire, not a measured static loaded radius. Front struts, rear multi-link, 14 US gallons, tire repair kit rather than a spare. Atkinson 1,993 cc direct-injected four, 81 × 96.7 mm, 13.9 compression, 145 hp. Traction motor 181 hp and 247 lb-ft, combined 204 hp. Direct drive with 2.231 electric motor ratio, low and high engine lock-up 1.409 and 0.708, final drive 4.438. Preserve the separate generator, traction motor and mechanical rear drive path.

## Reference measurements

The US table omits mirror dimensions and the axle-to-bumper split. [Honda Japan supplemental drawing index][jp] gives 995 mm front / 1,005 rear, 2,150 mm open mirrors, 1,940 mm folded, AWD open hatch height 2,135 mm and 17° breakover. [Honda Canada MY26 PDF][ca] also lists 2,150 mm width. Treat these as references for other markets. Use the 995:1005 split on 1,993.90 mm of US overhang for estimates of 991.965 / 1,001.935 mm. Set front X −2.34197525 m and rear X +2.35194475 m, with axles ±1.35001 m, X rearward, left +Z, road Y=0. Half track 803.91 / 811.53 mm and half body width 933.45 mm. Open mirrors ±1,075 mm estimated. US angles supersede the Japanese bumper angle data. No US breakover or complete factory panel, suspension pivot or interior surface coordinates were located. All such details below are approximate traces.

- [Factory side drawing][side] (448 × 194 px). Ground 168, hubs x≈95 / 331. Scale x between axles at 2,700.02 / 236 mm per pixel, rescale ends independently. Bumper to cowl line x≈10–115 and y≈88–67, header x≈188 y≈29 and highest roof y≈20. B-pillar seam x≈232, rear door y≈68 at x≈329, fixed quarter tip x≈364 y≈56, spoiler tip x≈392 y≈31. Handles x≈220 / 308. Lower door crease rises above the contrasting sill from x≈151 and returns near x≈279. Round rolled openings with narrow black extensions, marker forward of the front arch and a painted bulge tracing the outside. [US Sport Touring side photo][profile] shows the raised rear window base, wheel design, fuel door left aft and painted handles.
- [Factory plan][plan] (448 × 194 px). Front left, centerline y≈97. Body side edges near y≈21 / 173, mirror tips 9 / 185. Bowed cowl x≈146 inboard, 166 at sides. Two hood ridges converge on the grille. A long rectangular roof with twin rails pinches over the rear quarter. The Japanese roof cutout differs. Use the US single tilt moonroof. [Honda hybrid guide p.6][erg] shows the shorter opening, rear battery case and cargo floor on the same-generation 2023–25 US car. The pack is aft of the rear seat above the rear drive unit. Its housing, cooling duct and cable paths are illustrative for MY26.
- [Head-on US photo][front] at 512 px. Center x≈262. Long slim LED light bars wrap into the fenders above the larger faceted grille. Approximate upper grille polygon corners x/y (152,248), (371,248), (387,281), (358,326), (166,326), (137,281). Pronounced H with broad beveled hexagonal cells and a slender black brow. Low honeycomb slot between slanted, bright-edged corner ducts with dark slats. Angular painted side cheeks over black L-shaped outer blades. [White Sport Touring detail][fascia] shows round parking sensors, dark lower extension and amber marker on the arch trim. No separate round fog or visible recovery hook.
- [MY26 rear photograph][back] at 512 px. Center x≈261, spoiler corners x≈140 / 382, center stop lamp, wiper pivot (261,224), upright outer lights narrowing toward roof and curling into red horizontal liftgate blades below the dark garnish. Recessed plate and shallow central fold. Small dark model markings flank the hatch. [Honda finisher close-up][exit] shows a dark sensor strip with separate red reflectors, broad metallic lower insert, black center fins and paired open trapezoidal surrounds. Wrapped depth, outlet routing and local radii estimated.
- [Cockpit reference][cab]. US 9-inch center touch-screen above honeycomb strip with hazard button, three round climate knobs, phone tray and conventional lever on passenger side of the console buttons. Black three-spoke wheel with contrast stitching and deceleration selectors. Use the MY26 US Sport Touring gauge layout and heated wheel.

## Reconstruction and limits

The [stock view][stock] and [front detail][face] guide the angular corner blades. The [wheel close-up][wheelpic] shows a related MY25 Sport Touring wheel. Use the [replacement wheel listing][wheel] for an estimated 7.5-inch width and +45 mm offset. Face depth, spoke contours and tire tread are approximations. Compare the [exhaust catalog][pipe], [silencer][silencer] and [right finisher][finisher] with the two visible bezels. Model one passenger-side outlet and a closed insert behind the driver-side surround. The tube routing and clearances are illustrative. The [hybrid response guide][erg] (pp. 6 and 17) informs the rear pack, front auxiliary battery and orange leads. The cell layout and service components are schematic.

Use `node --test tests/crv-body.test.js tests/platform.test.js` for the envelope, trim and running gear. Run `node tools/check-directory-fit.mjs crv` for Low and High assembled mechanical-to-body triangle crossings. These are static checks. They do not establish suspension travel, coplanar contact, tooling tolerance or the published ramp angles, which are stored as reference data.

[stock]: https://www.schaumburghondaautos.com/assets/stock/colormatched/transparent/1280/cc_2026hos08_03_1280/cc_2026hos081996593_03_1280_ge.png
[face]: https://pictures.dealer.com/h/hondaofconcord/0287/d88322c398ce67cb47518b034d2be2f3x.jpg?impolicy=resize&w=1024
[wheel]: https://www.finishlinewheels.com/collections/honda-cr-v-oem-wheels
[wheelpic]: https://hips.hearstapps.com/hmg-prod/images/2025-honda-cr-v-hybrid-awd-sport-touring-111-679407c96423a.jpg
[pipe]: https://www.hondaautomotiveparts.com/v/2026/honda/cr-v/exhaust--exhaust-and-tail-pipes
[silencer]: https://www.hondapartsnow.com/genuine/honda~muffler~ex~18307-3d0-a11.html
[finisher]: https://www.hondapartsnow.com/genuine/honda~finisher~r~ex~18310-3d0-a01.html
[us]: https://hondanews.com/en-US/releases/release-2ecca7d29f72bf212c56033cca000993-2026-honda-cr-v-specifications-features-updated
[trim]: https://www.hondainfocenter.com/2026/CR-V/Feature-Guide/Features-by-Trim/
[ca]: https://www.honda.ca/-/media/Brands/Honda/Models/CR-V/2026/PDF/2026-Honda-CR-V-Specifications---EN_v5.pdf?rev=28bc5818477a45619478abd8be140974#page=4
[jp]: https://www.honda.co.jp/customer/auto/cr-v/faq/qa060/?from=faq_list
[plan]: https://www.honda.co.jp/customer/auto/cr-v/faq/qa060/image/01.jpg
[side]: https://www.honda.co.jp/customer/auto/cr-v/faq/qa060/image/02.jpg
[erg]: https://techinfo.honda.com/rjanisis/pubs/web/2023-2025-CR-V_Hybrid_ERG.pdf#page=6
[profile]: https://www.righthonda.com/viewdetails/new/7fars6h93te121719/2026-honda-cr-v-hybrid-sport-utility
[front]: https://www.jdpower.com/cars/2026/honda/cr-v-hybrid/sport-touring-awd/specs
[fascia]: https://www.hondamarysville.com/viewdetails/new/7fars6h9xte103802/2026-honda-cr-v-hybrid-4d-sport-utility
[back]: https://www.mcgrathhondaelgin.com/viewdetails/new/7fars6h93te104127/2026-honda-cr-v-hybrid-4d-sport-utility
[exit]: https://hdaa-a.hondadealers.com/cr-v/cr-v-specs-feature-modals/dual-chrome-exhaust-finishers?stub=0
[cab]: https://www.bravohondavictoria.com/honda-hr-v-vs-cr-v/

## 2026 Sport Touring Hybrid cabin

The [Honda seating guide](https://www.hondainfocenter.com/2026/CR-V/Feature-Guide/Interior-Features/Seating/) identifies perforated leather with orange stitching. The [interior gallery](https://automobiles.honda.com/2026/cr-v?tw=hybrid) informed the horizontal inserts, shaped bolsters and head restraints. The rear center armrest is stowed. The five selectable seat groups retain their service offsets.

[Honda interior measurements](https://www.hondainfocenter.com/2026/CR-V/Feature-Guide/Specifications/) list 55.6 and 52.6 inches of hip room and 57.9 and 55.9 inches of shoulder room for the front and rear rows. These are cabin clearances. Upholstery sections, stitching pitch and adjustment switches are estimated from photographs. Low and Medium detail omit the perforation shader.
