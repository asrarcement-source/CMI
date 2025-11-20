# Concrete Mix Intelligence (CMI) – Secret Cement Edition

CMI (Concrete Mix Intelligence) is a **fully client‑side web application** for
designing, optimizing and documenting concrete mixes.  It combines classic
methods such as the **Modified Andreassen particle‑packing model**, grid‑search
optimization, and absolute volume calculations with a simple predictive engine
(“Factory Brain”) that learns from your past mixes.  The application runs
entirely in the browser – no backend and no external dependencies – making it
ideal for deployment via GitHub Pages or direct file access.

## Features

* **Materials library** – Enter an unlimited number of materials (coarse
  aggregates, fine aggregates, cement and SCMs) with specific gravity,
  cost/tonne and full sieve analysis (% passing).  Materials are persisted in
  your browser’s local storage.
* **Target mix & ideal curve** – Select the concrete type (SCC, Pumpable,
  Normal, Pavement) and automatically compute the Modified Andreassen curve
  using sensible default values for the distribution modulus *q*.  Change
  `Dmax`, `Dmin` or *q* manually if required and visualise the ideal grading
  curve.
* **Aggregate optimisation** – Choose up to three aggregates and run a grid
  search to find the fractions that minimise grading error (and optionally
  cost).  The combined PSD is plotted alongside the ideal curve and a simple
  packing index is reported.
* **Mix design (absolute volume)** – Supply cement content, water/cement
  ratio, entrapped air and order volume.  The engine computes cement,
  water and aggregate masses per cubic metre and for the full order volume.
* **Experience & prediction (“Factory Brain”)** – Define a brain code and
  store up to ten reference mixes with measured slump and strengths.  The
  calibration routine determines the best *q* for each mix, builds a linear
  regression for slump prediction and computes average strength ratios (f₂/f₂₈,
  f₇/f₂₈, f₉₀/f₂₈).  Once calibrated, the brain can predict slump and strengths
  for new designs.  You can save brains to JSON, load them later, reset them
  or maintain multiple brain codes.
* **Bilingual interface** – The primary language is English; Arabic labels
  and hints are available through the language toggle (`EN / عربي`).  The app
  switches direction (`ltr`/`rtl`) and updates all text on the fly.
* **Reporting** – Generate a professional‑looking report that includes
  material tables, PSD charts, mix proportions, aggregate fractions and
  predicted performance.  The report embeds the provided Secret Cement logo and
  the developer signature (“Mr. Fadi M. Darwesh – QC & R & D Specialist”).
  Use your browser’s print feature to save or print to PDF.
* **Example mode** – A built‑in sample (`sample‑data.js`) demonstrates the
  entire workflow with a pre‑defined materials library, brain and mixes.

## Running the application

CMI runs in any modern web browser without installation.  You can either
double‑click `index.html` locally or host the folder via GitHub Pages.  To
experiment:

1. Clone or download this repository.
2. Open `cmi-secret-cement/index.html` in your browser.
3. (Optional) Deploy to GitHub Pages by pushing the `cmi-secret-cement`
   directory to a `gh-pages` branch.

## Usage workflow

### 1. Materials & PSD

1. In the **Materials & PSD** section, enter the material name, choose the type
   (coarse, fine, cement or SCM), specify the specific gravity and
   cost/tonne (optional).
2. Fill in the percent passing values for each sieve size.  Leave a field
   blank for a sieve that is not applicable.  Click **Add / Update Material**.
3. Repeat for all your aggregates and cements.  The table below shows all
   materials stored in the local database.  You can load or delete an entry
   using the buttons in the **Actions** column.

### 2. Target mix & Andreassen curve

1. Choose the concrete type (SCC, Pumpable, Normal, Pavement).  The app
   automatically sets a default *q* value.  You may edit `Dmax`, `Dmin` or
   `q` directly.
2. Click **Generate Ideal Curve**.  A dotted green line appears on the PSD
   chart representing the target grading.

### 3. Aggregate optimisation

1. Select up to three aggregates (coarse or fine) using the checkboxes.
2. Click **Run Optimisation**.  The algorithm performs a grid search over
   possible fractions (default step = 5 %) and reports the best
   combination.  The combined PSD is drawn in blue alongside the ideal
   curve.
3. Review the suggested fractions, error, cost factor (if costs are
   provided) and packing index.  These values feed into the subsequent mix
   design step.

### 4. Mix design (absolute volume)

1. Enter the cement content, water/cement ratio, entrapped air (%) and order
   volume.  Binder type is a descriptive field (e.g. *OPC*, *OPC + FA*).
2. Click **Calculate Mix**.  Two tables appear showing the mass of cement,
   water and each aggregate per cubic metre and for the total order volume.
3. If you intend to save this mix as a reference for the brain, fill in the
   measured slump and strengths (f₂, f₇, f₂₈, f₉₀ if available), superplasticiser
   type and dosage.  Then click **Save as Experience**.  The mix is saved
   under the current brain code.

### 5. Factory brain (experience & prediction)

1. Enter a **Brain Code** (e.g. `SCC_M40_LINE1`) or leave the code from
   previous sessions.
2. Once you have saved a few experiences (10 is recommended), click
   **Calibrate Brain**.  The system determines the best *q* values for each
   mix, builds a slump regression model and computes strength ratios.
3. Click **Predict Performance** to estimate slump and strengths for your
   current design.  The results appear below.
4. Use **Save Brain** to download the current brain as a JSON file.  Use
   **Load Brain** to import an existing brain.  Use **Reset Brain** to clear
   all mixes and models for the current code.

### 6. Reporting & print

After generating the ideal curve, running optimisation and completing the mix
design, click **Print / Export Report**.  A print‑friendly report will be
assembled containing the PSD chart, mix tables, aggregate fractions and
predicted performance.  Use your browser’s print dialog to save it as a PDF.

### Example mode

To quickly see the system in action, click **Load Example** at the bottom of
the page.  This imports a set of example materials, mixes and a brain.  The
ideal curve is generated automatically, and the brain is calibrated so you can
experiment with predictions without entering any data.  A message reminds you
that the data are only for demonstration.

## Developer notes

* **File structure** – All logic resides in separate JavaScript modules:
  `engine.js` for scientific calculations, `optimizer.js` for particle packing
  optimisation, `brain.js` for the factory brain, `storage.js` for local
  persistence, `i18n.js` for translation and `ui.js` for constructing the UI
  and wiring up events.  Additional assets live in the `assets/` folder.  A
  sample dataset is provided in `sample-data.js`.
* **Extensibility** – The modular design makes it straightforward to add
  support for SCMs, additional performance parameters, more advanced
  optimisation algorithms or alternative packing models.  You can also
  enhance the `brain.js` module with more sophisticated machine learning
  techniques.
* **Language support** – To add more languages, extend the `strings` object
  in `i18n.js` and update the language toggle.  Add appropriate `dir`
  handling if necessary.
* **Customising the logo** – Replace `assets/secret-cement-logo.svg` with
  your own SVG (maintain the same file name) to brand the application for
  another company.

## Release notes

### Version 1.0.0 – Hyper‑Expert Edition

* Initial public release of CMI – Secret Cement Edition.
* Implements full particle packing optimisation and mix design pipeline.
* Supports multiple brain codes, saving/loading brains and JSON export.
* Added bilingual English/Arabic UI with dynamic text switching.
* Includes example dataset demonstrating the entire workflow.
* Enables generating print‑ready reports with embedded logo and developer
  signature.

---

**Prepared by:** Mr. Fadi M. Darwesh – QC & R & D Specialist  
**Contact:** asrar.cement@gmail.com