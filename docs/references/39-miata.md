# 39 | 2024 Mazda MX-5 Miata Club 6MT (US ND3)

[US specification deck, last page](https://filecache.mediaroom.com/mr5mr_mazdausa2/223524/download/2024%20MX-5%20Spec%20Deck.pdf). Soft top Club with 17 x 7 black wheels and 205/45R17 tires, regular 11-inch front vented and rear solid brakes, double wishbone front, multi-link rear. Preserve the existing six-speed front-midship four, rear drive and four-stud wheels. No BBS/Brembo/Recaro package. Axles X +/-1155, hubs Z +/-748 / 751.5 and Y 308.15 mm. [ND overhang diagram](https://www.auto-data.net/en/mazda-mx-5-iv-nd-facelift-2023-2.0-skyactiv-g-184hp-45806) gives 760 / 845, so ends are X -1915 / +2000. Width 1735 mm, mirror span 1918. The catalogue 1240 mm roof height is for a closed car. Keep the roof folded below the head restraints.

[Club front view](https://www.capitalone.com/cars/new-2024-mazda-mx-5-miata/club-in-charlotte-nc), [side and tail photographs](https://www.carpro.com/vehicle-reviews/2024-mazda-mx-5-club-with-brembo-bbs-recaro-package-review). Use body landmarks only from the package photographs. Normalize to wheel centers. Front wing high point moves inboard from the hood cut, windshield foot X -447, upper bow +122, shoulder dips beside mirror then rises through fuel flap toward rear wheel. Sill undercut and rising rocker meet a rounded door heel in front of the rear arch. Sculpted nose carries corner extensions and tapered side markers, lower rear rolls toward the right-hand twin outlets. Ring lenses corrected for tail height, separate triangular repeaters and rear valance return.

Sections, mirror station, sill, cover curvature, stowed cloth, LED sizes and trim depths are inferred. No factory CAD, tire load deformation or soft-top animation. Check `tools/chassis-check.mjs miata` for four elevations, assembled and exploded views, plus showroom cards, component thumbnails and both geometry tiers in `tests/miata.test.js`.

## Imported ND shell

2015 Mazda MX-5 by Ddiaz Design (https://sketchfab.com/ddiaz-design)
https://sketchfab.com/3d-models/2015-mazda-mx-5-d3658b24efc44a72af203ffc2a0f8791
Source and adapted panel geometry licensed under CC BY-NC-SA 4.0
https://creativecommons.org/licenses/by-nc-sa/4.0/
Changes include axle alignment, panel separation, material replacement, animation of the fabric roof and glazing, replacement of static driveline and cockpit, and geometry compression.

Rebuild with node tools/import-miata.mjs path/to/2015_mazda_mx-5.glb.
The supplied earlier ND body is an approximation for the US 2024 Club. Early fascias and lights differ. Retain the US 2.0 L, 181 hp, 151 lb-ft, RWD, six-speed manual, asymmetric LSD, tower brace and 8.8-inch screen. Panel fit, hidden liners and exhaust supports are visual estimates, not factory CAD.
https://news.mazdausa.com/vehicles-2024-mx-5
https://newsroom.mazda.com/en/publicity/release/2015/201505/150520a.html

The Miata-only soft top follows an illustrative folding path using the donated roof and pane surfaces. The rear optics add a separate running-light ring, centre lens and swept light guide.
