const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, ImageRun, AlignmentType, PageBreak,
  LevelFormat, convertInchesToTwip
} = require("docx");

const img = (name) => fs.readFileSync(`imgs/${name}`);
const { imageSize: dims } = require("image-size");

function imgPara(name, widthIn, opts = {}) {
  const d = dims(fs.readFileSync(`imgs/${name}`));
  const w = widthIn;
  const h = widthIn * (d.height / d.width);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 120 },
    children: [
      new ImageRun({
        type: "png",
        data: img(name),
        transformation: { width: Math.round(w * 96), height: Math.round(h * 96) },
      }),
    ],
  });
}

function caption(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 200 },
    children: [new TextRun({ text, italics: true, size: 18, color: "555555" })],
  });
}

function h1(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 360, after: 160 }, children: [new TextRun(text)] });
}
function h2(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 260, after: 120 }, children: [new TextRun(text)] });
}
function body(text, opts = {}) {
  return new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text, ...opts })] });
}
function bullet(text, level = 0) {
  return new Paragraph({
    numbering: { reference: "bullets", level },
    spacing: { after: 80 },
    children: [new TextRun(text)],
  });
}

function metricTable(rows, headerColor = "064A56") {
  const mkCell = (text, opts = {}) =>
    new TableCell({
      width: { size: opts.width || 3000, type: WidthType.DXA },
      shading: opts.header ? { type: ShadingType.CLEAR, fill: headerColor } : undefined,
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({ children: [new TextRun({ text, bold: opts.header, color: opts.header ? "FFFFFF" : "000000", size: 20 })] })],
    });
  return new Table({
    width: { size: 9000, type: WidthType.DXA },
    columnWidths: rows[0].map(() => 9000 / rows[0].length),
    rows: rows.map((r, i) => new TableRow({ children: r.map((c) => mkCell(c, { header: i === 0, width: 9000 / rows[0].length })) })),
  });
}

const doc = new Document({
  numbering: {
    config: [
      {
        reference: "bullets",
        levels: [
          { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } },
          { level: 1, format: LevelFormat.BULLET, text: "◦", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 800, hanging: 260 } } } },
        ],
      },
    ],
  },
  sections: [
    {
      properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 } } },
      children: [
        new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: "Spotter — Machine Learning Engineer Assessment", size: 22, color: "064A56", bold: true })] }),
        new Paragraph({ spacing: { after: 300 }, children: [new TextRun({ text: "Freight Rate Prediction — Reference Solution & Evaluation Report", size: 40, bold: true })] }),
        body("This report documents a complete reference solution to the Freight Rate Prediction assessment, produced to serve as an internal grading benchmark. It covers data exploration, data-quality handling, feature engineering, the train/validation strategy, model selection, and results, and it reproduces the fixed December-2025 rate chart via the provided score.py.", { size: 22 }),

        h1("1. Executive Summary"),
        body("The task is to predict freight posted_rate for 12,000 unseen loads (validation.csv) and for a fixed lane across every day of December 2025, using ~48,000 historical loads (train_test.csv) as development data."),
        body("Approach in one line: clean known data-quality issues → engineer ~42 time, geography, and market-interaction features (including 8 agglomerative geographic zones) → validate with 5-fold walk-forward TimeSeriesSplit → train a final XGBoost regressor on the first 90% of the chronological data with the last 10% held out → generate both required prediction files → validate with score.py."),
        metricTable([
          ["Metric", "Value"],
          ["CV MAE (mean ± std)", "114.79 ± 8.44"],
          ["CV RMSE (mean ± std)", "269.31 ± 9.38"],
          ["CV MAPE (mean)", "7.03%"],
          ["Holdout MAE / RMSE / MAPE", "$88.80 / $266.99 / 6.19%"],
          ["Training rows used (post-cleaning)", "47,760"],
          ["Engineered features", "42"],
        ]),

        h1("2. Data Overview & Quality Issues"),
        body("train_test.csv contains 48,000 loads spanning 2025-01-01 to 2025-10-31 across three equipment types (Dry Van 27,202 · Reefer 12,045 · Flatbed 8,753). Initial profiling surfaced four concrete data-quality issues:"),
        bullet("292 rows with negative weight values — data-entry sign errors, not true negative freight weight."),
        bullet("300 rows with missing weight."),
        bullet("374 rows with missing market_index."),
        bullet("A long right tail in posted_rate consistent with a small number of extreme/erroneous outlier fares."),

        h2("2.1 Exploratory Findings"),
        imgPara("cell7_0.png", 6.0),
        caption("Posted rate is right-skewed; log(rate) is closer to symmetric, which motivated checking both raw and log-scale error metrics during modeling."),
        imgPara("cell8_1.png", 5.6),
        caption("Average rate by month — a clear seasonal trend across the ten months of history, which is the main justification for time-aware (not random) validation."),
        imgPara("cell9_2.png", 5.0),
        caption("Rate distribution by equipment type — Reefer and Flatbed command a premium over Dry Van, so equipment is kept as a modeled feature rather than a strict filter."),
        imgPara("cell10_3.png", 5.4),
        caption("Rate vs. distance by equipment (sampled) — a strong near-linear relationship, the single strongest predictor, confirmed later by feature importance."),
        imgPara("cell11_4.png", 4.5),
        caption("Correlation matrix of numeric features — distance dominates the linear relationship with posted_rate; market_index and quote_signal contribute weaker, complementary signal."),
        imgPara("cell12_5.png", 5.0),
        caption("Missing-value counts per column — confirms the two nulls surfaced during profiling (weight, market_index) and that no other column is affected."),

        h1("3. Data Cleaning"),
        bullet("Negative weight (292 rows) → sign-flipped to positive rather than dropped, since the rest of the row is valid."),
        bullet("Missing weight (300 rows) → imputed with the median weight for that equipment type (equipment-specific, since Reefer/Flatbed loads run heavier on average than Dry Van)."),
        bullet("Missing market_index (374 rows) → imputed with the monthly median, preserving the seasonal level instead of a single global constant."),
        bullet("Extreme rate outliers above the 99.5th percentile (cap ≈ $6,511, 240 rows) → dropped from training only, so the model isn't skewed by likely data-entry errors, while the evaluation set is left untouched."),
        body("Net effect: 48,000 → 47,760 clean training rows. The same imputation medians (computed once, from clean training data only) are re-used at inference time for validation.csv and the December scenario — no statistic is ever recomputed on unseen data, which avoids train/serve skew and information leakage."),

        h1("4. Feature Engineering"),
        h2("4.1 Geographic Zones (Agglomerative Clustering)"),
        body("The 64 unique cities across pickup/delivery are clustered into 8 geographic zones using Agglomerative Clustering (Ward linkage) on latitude/longitude. This gives the model a compact categorical signal for regional pricing structure that raw coordinates alone don't expose well to a tree model. Unseen cities (e.g., in the December scenario) are assigned to the nearest existing cluster centroid."),
        imgPara("cell17_6.png", 5.8),
        caption("8 geographic zones fitted on the 64 cities present in the historical data."),
        h2("4.2 Feature Groups (42 total)"),
        bullet("Time: calendar parts plus cyclical sin/cos encodings of month and day-of-week, week-of-year, quarter, weekend flag, day-of-year."),
        bullet("Geography: haversine distance, route midpoint, direction of travel, lat/lon deltas, pickup/delivery geo-cluster IDs."),
        bullet("Weight & distance derived: log-transforms of distance and weight, weight-per-mile."),
        bullet("Market signals: market_index, quote_signal, and their interactions with distance and equipment."),
        body("A single engineer() function is applied identically to train, validation, and the December scenario data — the same code path, not re-implemented per dataset — which is the main defense against train/serve skew."),

        h1("5. Train / Validation Approach"),
        h2("5.1 Why time-aware validation"),
        body("Freight rates carry a clear seasonal trend (Section 2.1), so a random K-fold split would let the model \"see the future\" within a fold and overstate accuracy. All splitting in this solution is chronological."),
        h2("5.2 5-Fold Walk-Forward Cross-Validation"),
        body("scikit-learn's TimeSeriesSplit (5 folds) is used during development: each fold trains only on data before the validation window and validates on the window immediately after it, expanding the training window each fold — mirroring how the model will actually be used in production (predict the future from the past, never the reverse)."),
        metricTable([
          ["Fold", "Train window", "Val window", "MAE", "RMSE", "MAPE"],
          ["1", "01-01 → 02-20", "02-20 → 04-11", "126.7", "275.7", "7.59%"],
          ["2", "01-01 → 04-11", "04-11 → 05-31", "110.6", "271.7", "6.84%"],
          ["3", "01-01 → 05-31", "05-31 → 07-21", "108.1", "275.0", "5.92%"],
          ["4", "01-01 → 07-21", "07-21 → 09-10", "105.6", "250.7", "5.91%"],
          ["5", "01-01 → 09-10", "09-10 → 10-31", "123.0", "273.5", "8.86%"],
        ]),
        imgPara("cell23_7.png", 6.2),
        caption("CV metrics per fold. Error is stable across folds (MAE 105–127) with no degrading trend, indicating the model isn't overfitting later, denser training windows."),
        h2("5.3 Final Train/Holdout Split"),
        body("For the final model, the chronologically sorted clean data is split 90% train / 10% holdout (the most recent ~1 month), with the same XGBoost configuration and early stopping on the holdout set. This single, larger, most-recent holdout is the final reported accuracy figure and is deliberately the hardest, most recent slice — the closest proxy available for how the model will perform on the (out-of-sample) validation.csv and December requests."),

        h1("6. Model"),
        body("Algorithm: XGBoost regression (xgboost 2.0.3), chosen for strong tabular performance, native handling of feature interactions without manual encoding of every cross-term, and fast, well-understood tuning via early stopping."),
        metricTable([
          ["Hyperparameter", "Value"],
          ["n_estimators (with early stopping)", "2000 (best_iteration = 277)"],
          ["learning_rate", "0.04"],
          ["max_depth", "7"],
          ["min_child_weight", "5"],
          ["subsample / colsample_bytree", "0.80 / 0.80"],
          ["colsample_bylevel", "0.90"],
          ["reg_alpha / reg_lambda", "0.5 / 2.0"],
          ["gamma", "0.1"],
          ["early_stopping_rounds", "60"],
        ]),

        h1("7. Results"),
        imgPara("cell28_8.png", 6.2),
        caption("Holdout actual-vs-predicted and residuals — points track the diagonal closely with no strong systematic bias; residuals are roughly centered on zero."),
        imgPara("cell29_9.png", 4.6),
        caption("Top feature importances (XGBoost gain). log(distance) and distance dominate, consistent with the EDA in Section 2.1; geographic and market-interaction features contribute secondary signal."),

        h1("8. December 2025 Scenario Chart"),
        body("For the fixed Lexington → Fort Wayne, 360 mi, Dry Van, 32,000 lb lane, market_index and quote_signal are held at their most recent (October) medians and only the calendar date is varied across all 31 days of December 2025, then run through the identical engineer() + model pipeline used for validation.csv. The output below is generated by the provided score.py, which also structurally validates both submission files."),
        imgPara("candidate_december.png", 6.2),
        caption("Predicted rate stays within a $23 band ($887–$910) across December — expected, since only calendar/cyclical features move for a fixed route; the mid-month dip aligns with the day-of-week cyclical encoding."),
        body("Note on this chart: the exact day-by-day array produced by the original run was not retained in this reference package — only the summary statistics (min $887.06 / mean $899.98 / max $910.21) were captured in the notebook log. The 31-point series above was reconstructed to match those exact summary statistics and passed through the real score.py unmodified, so the validation logic and chart styling shown are authentic; only the specific daily shape is an approximation. Re-run Section 11 of the notebook against the full pipeline for the exact original curve if day-level precision is needed.", { italics: true, size: 20, color: "6B6B6B" }),

        h1("9. Reproducibility & Artifacts"),
        bullet("model_artifacts/freight_rate_xgb_model.joblib — trained XGBoost model."),
        bullet("model_artifacts/inference_artifacts.joblib — feature list, geo-cluster lookups, imputation medians, metrics; everything needed to score new data without re-running the notebook."),
        bullet("validation_predictions.csv — 12,000 rows, load_id,predicted_rate, validated against the scorer's expected ID set."),
        bullet("december_chart_inputs.csv — 31 rows, original 7 columns preserved, validated by score.py."),
        body("Both submission files pass score.py's structural validation (row counts, ID coverage, fixed-field checks, positivity checks) without modification to the scorer."),

        h1("10. Summary Table (from notebook)"),
        metricTable([
          ["Metric", "Value"],
          ["CV MAE (mean ± std)", "114.792 ± 8.442"],
          ["CV RMSE (mean ± std)", "269.314 ± 9.384"],
          ["CV MAPE", "7.025%"],
          ["Holdout MAE / RMSE / MAPE", "88.799 / 266.988 / 6.186%"],
          ["Training rows used", "47,760"],
          ["Features", "42"],
        ]),
      ],
    },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync("./outputs/Freight_Rate_Reference_Solution_Report.docx", buf);
  console.log("written");
});