# Image credits

All cell images in this folder are real specular microscopy images of the corneal endothelium, reused under their licences.
Each is kept at its native resolution (no upscaling): Fig. 4 panels 333 x 171, Fig. 3a 425 x 193, healthy 468 x 189.
Only the panel letter strip or a dark scan edge was cropped off, and portrait panels were rotated 90 degrees.
The `*_m.png` overlays were made for this demo with classic image processing: dark, round drops against the local cell
brightness, cleaned by morphological opening and smoothed (pink = guttae, blue = the darkest core of a few drops,
yellow = large out-of-focus regions). They are not the output of any real detector and not the paper's segmentation.

## f4a, f4b, f4c, f4d, f4e, f4f, f4g, f4h, f3a

- Source: Vigueras-Guillén JP, van Rooij J, van Dooren BTH, Lemij HG, Islamaj E, van Vliet LJ, Vermeer KA.
  "DenseUNets with feedback non-local attention for the segmentation of specular microscopy images of the corneal
  endothelium with guttae." Scientific Reports 12, 14035 (2022). https://doi.org/10.1038/s41598-022-18180-1
- Article page: https://pmc.ncbi.nlm.nih.gov/articles/PMC9388684/
- Licence: Creative Commons Attribution 4.0 International (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/
  (stated on the article page; Europe PMC lists the licence as "cc by").
- Files used: Figure 4, column (I) "Specular image", rows (a) to (h) -> f4a to f4h (guttae grades 3, 3, 4, 4, 5, 5, 6, 6
  per the figure caption); Figure 3, panel (a) -> f3a (guttae grade 5). Full-size figures from
  https://media.springernature.com/full/springer-static/image/art%3A10.1038%2Fs41598-022-18180-1/MediaObjects/41598_2022_18180_Fig4_HTML.png
  and ..._Fig3_HTML.png. The panel letter was cropped off each tile.
- The ECD, CV, HEX and cell counts shown with f4a to f4h are the values printed beside each row of Figure 4
  (the paper's method, and the manual gold standard in brackets).

## healthy

- Source: "Cornea endothelium specular.jpg", Wikimedia Commons, by Professor Philippe Gain.
  https://commons.wikimedia.org/wiki/File:Cornea_endothelium_specular.jpg
- Licence: Creative Commons Attribution-ShareAlike 3.0 (CC BY-SA 3.0), https://creativecommons.org/licenses/by-sa/3.0/
- Changes: dark scan edge cropped, rotated 90 degrees, native resolution kept. The cropped tile (healthy.jpg) is shared under the same CC BY-SA 3.0 licence.

## Arrangement

The images come from different eyes. In the demo they are placed into invented patients and visits
(results_STUDY-A, 001-001-R, ...) and ordered by guttae grade, as sample data. No real patient, study or site is shown.
