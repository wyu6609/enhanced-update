# Toyota gasoline drivetrains

These 11 installations use the existing crank and chassis coordinate frames. The gearbox view separates each transmission by function and retains the original wheel and axle attachment points. Each assembly is selectable, and the covers use the viewer's X-ray material.

The schematics establish the component arrangement and power paths. Housing profiles, depths, centres, spline and tooth counts, friction discs, fasteners, colour and clearances are illustrative. The animation demonstrates motion at a reduced speed. It does not simulate gear changes, clutch pressure, calibrated engine speed or oil flow. The linked drawings are references for original geometry. No scanned pages or extracted manufacturer meshes are shipped.

## Transverse eight-speed

The 2020 Camry XLE V6 and 2024 Camry TRD use the UA80E. The 2024 Highlander LE and Grand Highlander XLE with the 2.4 turbo and FWD use the UA81E. Both installations show a front planetary gearset, a compound rear unit, C1 through C4, B1 and B2, an engine-driven oil pump chain, converter elements, countershaft, valve body and strainer. Toyota's UA80E cutaway provides the common schematic. The UA81E parts diagrams confirm the two gear units, pump and drive arrangement. Internal valve and clutch details use the UA family reference.

- Toyota Camry service information, [UA80E geartrain X134134C01][ua], [oil pump X134141C01][pump] and [linear solenoids][sol].
- Toyota repair diagrams, [2018-2020][early] and [2022-2024][late].
- Toyota parts illustrations for [Highlander][high], [Grand Highlander][grand], [UA81E identification][ua81] and [pump and sprocket][ua81pump].
- Representative axle ratios for [Camry V6][camryratio], [Highlander][highratio] and [Grand Highlander][grandratio].

## Direct Shift CVT

The Corolla sedan and Corolla Hatchback SE use Toyota's mechanical launch path in parallel with the pulley path. No. 1 driven and No. 2 drive gears meet at the synchronizer. The illustrated belt mode lets those gears turn independently while the secondary sheave drives C2, the reduction pair, the pinion and the differential. The fork, stroke sensor, reverse brake, input planetary assembly and C1 clutch sit on the gear side.

- Toyota [Direct Shift-CVT overview][direct] and [K120 schematics X140708C01, X140920C01 and X140707C01][k120].
- Toyota [K120 hydraulic control][hydraulic].
- Final reduction for the [sedan][sedan] and [hatch][hatch].

## Six-speed manuals

The 2021 GR Yaris RZ High Performance and 2023 GR Corolla Circuit share the EA family twin-output layout. A common 1st/reverse drive gear, a common 4th/5th drive gear, the two final pinions and the reverse idler follow the Toyota diagrams. The synchronizer rings show triple cones for 1 through 3, double for 4 and single for 5, 6 and reverse.

The 2024 GR86 uses a longitudinal TL70. Its input and output share an axis above the countershaft. The assembly demonstrates direct fifth and locates sixth near the tail. The previous-generation TL70 section establishes placement, checked against the 2024 transmission gear catalog and Toyota specifications.

- Toyota [EA67F geartrain X147243C01][ea], [2023 GR Corolla drivetrain manual][gr] pages 181 and 185, [US GR Corolla ratios][grratios] and [2020 GR Yaris release][yratios].
- Toyota [TL70 section X108369E02][tl], [2024 GR86 gear catalog][parts86] and [2024 GR86 transmission specifications][ratios86].

## Longitudinal eight-speed

The 2025 Supra 3.0 Premium automatic uses the B58 installation and the A90 8HP51 section for layout. This section shows four planetary sets with the B1 and B2 holding brakes, then K3, K1 and K2 between P3 and P4. The hydraulic unit sits below the gears with the transmission computer, oil pump and hydraulic accumulator.

- Toyota [8HP51 geartrain X134048C01][supra], [mechatronics X134050C01][mecha] and [double-vane oil pump][vane]. The Toyota drawings are A90 family references from the earlier service manual.
- ZF [8HP principles and shift elements][zf].

## Checks

Run `node --test tests/toyota-drivetrain.test.js tests/powertrain.test.js tests/grcorolla.test.js tests/directory-engineering.test.js tests/additions.test.js tests/platform.test.js`. These tests cover selectable groups, finite geometry, shaft placement, independent rotations, repeatable seeks, wheel connections and low-tier geometry limits.

[ua]: https://jdmfsm.info/Auto/Japan/Toyota/Camry/XV70%20Camry%20%282017-%29/2017-2022%20Camry%20ASV70%20ASV71%20AXVA70%20GSV70%20MXVA71%20Service%20Manual%20Australia%20%28N00294%29/N00294/manual/ncf/contents/NM1000000016OE0.html
[pump]: https://jdmfsm.info/Auto/Japan/Toyota/Camry/XV70%20Camry%20%282017-%29/2017-2022%20Camry%20ASV70%20ASV71%20AXVA70%20GSV70%20MXVA71%20Service%20Manual%20Australia%20%28N00294%29/N00294/manual/ncf/contents/NM1000000016ODK.html
[sol]: https://jdmfsm.info/Auto/Japan/Toyota/Camry/XV70%20Camry%20%282017-%29/2017-2022%20Camry%20ASV70%20ASV71%20AXVA70%20GSV70%20MXVA71%20Service%20Manual%20Australia%20%28N00294%29/N00294/manual/ncf/contents/NM1000000016ODM.html
[early]: https://estimate.mymitchell.com/t3Portal/document/rm/RM3390U/xhtml/RM1000000014TVI.html?hashId=RM1000000014TVI&linkId=d2583e5020
[late]: https://estimate.mymitchell.com/t3Portal/document/rm/RM3390U/xhtml/RM100000001XL2K.html?hashId=RM100000001XL2K&linkId=d2583e7916
[high]: https://www.toyotapartsdeal.com/parts-list/2024-toyota-highlander/power_train_chassis/planetary_gear_reverse_piston_counter_gear_atm.html
[grand]: https://www.toyotapartsdeal.com/parts-list/2024-toyota-grand_highlander/power_train_chassis/planetary_gear_reverse_piston_counter_gear_atm.html
[ua81]: https://www.toyotapartsdeal.com/parts-list/2024-toyota-grand_highlander/power_train_chassis/transaxle_or_transmission_assy_gasket_kit_atm.html
[ua81pump]: https://www.toyotapartsdeal.com/parts-list/2024-toyota-grand_highlander/power_train_chassis/torque_converter_front_oil_pump_chain_atm.html
[camryratio]: https://www.new-cars.com/toyota/camry/2024/specs.html
[highratio]: https://www.caranddriver.com/toyota/highlander/specs/2024/toyota_highlander_toyota-highlander_2024
[grandratio]: https://www.caranddriver.com/toyota/grand-highlander/specs/2024/toyota_grand-highlander_toyota-grand-highlander_2024
[direct]: https://global.toyota/en/mobility/tnga/powertrain2018/cvt/
[k120]: https://jdmfsm.info/Auto/Japan/Toyota/Corolla/E210%20Corolla%20%282018-%29/2018-2022%20Corolla%20Auris%20MZEA11%20MZEA12%20NRE210%20ZRE210%20ZWE211%20ZRE212%20Service%20Manual%20General%20%28N00330%29/N00330/manual/ncf/contents/NM100000001BWH1.html
[hydraulic]: https://www.jdmfsm.info/Auto/Japan/Toyota/Corolla/E210%20Corolla%20%282018-%29/2018-2022%20Corolla%20Auris%20MZEA11%20MZEA12%20NRE210%20ZRE210%20ZWE211%20ZRE212%20Service%20Manual%20General%20%28N00330%29/N00330/manual/ncf/contents/NM100000001WWZ9.html
[sedan]: https://www.caranddriver.com/toyota/corolla/specs/2024/toyota_corolla_toyota-corolla-sedan_2024
[hatch]: https://www.caranddriver.com/toyota/corolla/specs/2024/toyota_corolla_toyota-corolla-hatchback_2024
[ea]: https://jdmfsm.info/Auto/Japan/Toyota/Yaris/XP210%20Yaris%20%282020-%29/2020-2021%20Yaris%20and%20Hybrid%20KSP211%20MXPA10%20MXPA11%20MXPH10%20MXPH11%20GXPA16%20Service%20Manual%20Europe%20%28N00360%29/N00360/manual/ncf/contents/NM100000001S81C.html
[gr]: https://jdmfsm.info/Auto/Japan/Toyota/Corolla/E210%20Corolla%20%282018-%29/2023%20GR%20Corolla%20Service%20Manual%20USDM/04%20Drivetrain.pdf
[grratios]: https://www.toyota.com/content/dam/toyota/brochures/pdf/2023/gr-corolla_ebrochure.pdf
[yratios]: https://media.toyota.co.uk/wp-content/uploads/sites/5/2021/03/1605890847201029MGRYarisFullRelease.pdf
[tl]: https://jdmfsm.info/Auto/Japan/Toyota/86/ZN6%2086%20GT86%20Scion%20FR-S%20%282012-2021%29/2012-2019%2086%20ZN6%20Service%20Manual%20General%20%28N00274%29/N00274/manual/ncf/contents/NM1000000011BID.html
[parts86]: https://www.toyotapartsdeal.com/parts-list/2024-toyota-gr86/power_train_chassis/transmission_gear_mtm.html
[ratios86]: https://www.toyota.com/content/dam/toyota/brochures/pdf/2024/gr86_ebrochure.pdf
[supra]: https://jdmfsm.info/Auto/Japan/Toyota/Supra/A90%20Supra%20%282019-%29/2019-2021%20Supra%20DB01%20DB02%20DB21%20DB22%20DB41%20DB42%20Service%20Manual%20Europe%20%28N00353%29/N00353/manual/ncf/contents/NM100000001J609.html
[mecha]: https://jdmfsm.info/Auto/Japan/Toyota/Supra/A90%20Supra%20%282019-%29/2019-2021%20Supra%20DB01%20DB02%20DB21%20DB22%20DB41%20DB42%20Service%20Manual%20Europe%20%28N00353%29/N00353/manual/ncf/contents/NM100000001J60A.html
[vane]: https://jdmfsm.info/Auto/Japan/Toyota/Supra/A90%20Supra%20%282019-%29/2019-2021%20Supra%20DB01%20DB02%20DB21%20DB22%20DB41%20DB42%20Service%20Manual%20Europe%20%28N00353%29/N00353/manual/ncf/contents/NM100000001J60F.html
[zf]: https://www.zf.com/products/en/cars/products_64238.html
