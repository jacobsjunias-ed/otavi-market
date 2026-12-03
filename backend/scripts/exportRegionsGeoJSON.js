/**
 * exportRegionsGeoJSON.js
 *
 * Reads the existing seedData.js (REGIONS + PRICE_HISTORY), computes the
 * average price per region for three representative crops (maize, mahangu,
 * cattle — chosen because each is grown across 6-7 of the 14 regions, giving
 * good map coverage), and writes a single GeoJSON file with those averages
 * attached as properties on each region polygon.
 *
 * This GeoJSON is what you import into GeoServer. One file, published three
 * times under three different layer names with three different SLD styles
 * (one per crop) satisfies "a styled WMS with a minimum of 3 layers," while
 * the same underlying feature type also gets served via WFS automatically.
 *
 * USAGE (from your backend folder):
 *   node scripts/exportRegionsGeoJSON.js
 *
 * Place this file in backend/scripts/ (create that folder if it doesn't
 * exist), since it requires ../data/seedData relative to its own location.
 */

const fs = require("fs");
const path = require("path");
const { REGIONS, PRICE_HISTORY, SELLER_LISTINGS, BUYER_REQUESTS } = require("../data/seedData");

// Approximate region boundary polygons (same ones used as the fallback map
// geometry in the frontend). These are simplified, illustrative outlines —
// not survey-accurate — which is fine for a thematic choropleth demo, but
// worth stating plainly as a limitation in your report's Conclusions section.
const REGION_POLYGONS = {
  "zambezi": [[23.5, -17.5], [25.2, -17.4], [25.3, -18.0], [24.0, -18.2], [23.5, -17.5]],
  "kavango-east": [[19.5, -17.8], [21.5, -17.9], [21.4, -18.5], [20.0, -18.4], [19.5, -17.8]],
  "kavango-west": [[18.2, -17.5], [19.5, -17.8], [19.4, -18.6], [18.1, -18.4], [18.2, -17.5]],
  "ohangwena": [[15.8, -17.3], [17.5, -17.4], [17.4, -17.7], [15.9, -17.6], [15.8, -17.3]],
  "omusati": [[14.2, -17.2], [15.2, -17.3], [15.1, -18.3], [14.1, -18.2], [14.2, -17.2]],
  "oshana": [[15.4, -17.6], [16.0, -17.7], [15.9, -18.4], [15.3, -18.3], [15.4, -17.6]],
  "oshikoto": [[16.0, -17.6], [17.5, -17.8], [17.3, -19.2], [15.8, -19.0], [16.0, -17.6]],
  "otjozondjupa": [[16.0, -19.2], [20.5, -19.3], [21.0, -21.2], [16.2, -21.0], [16.0, -19.2]],
  "khomas": [[16.5, -22.1], [18.2, -22.2], [18.0, -23.2], [16.3, -23.0], [16.5, -22.1]],
  "erongo": [[14.0, -21.0], [16.2, -21.0], [16.3, -23.0], [14.2, -23.1], [14.0, -21.0]],
  "hardap": [[14.8, -23.1], [19.8, -23.3], [19.6, -25.5], [15.0, -25.2], [14.8, -23.1]],
  "karas": [[15.0, -25.2], [20.0, -25.6], [19.8, -28.9], [16.2, -28.8], [15.0, -25.2]],
  "kunene": [[11.7, -17.2], [14.2, -17.2], [15.8, -19.0], [13.2, -21.0], [11.7, -17.2]],
  "omaheke": [[18.2, -21.2], [21.0, -21.2], [20.8, -24.0], [18.4, -23.8], [18.2, -21.2]],
};

const TARGET_CROPS = ["maize", "mahangu", "cattle"];

function averagePriceByRegion(crop) {
  const rows = PRICE_HISTORY.filter((r) => r.crop === crop);
  const sums = {};
  const counts = {};
  rows.forEach((r) => {
    sums[r.region] = (sums[r.region] || 0) + r.price;
    counts[r.region] = (counts[r.region] || 0) + 1;
  });
  const averages = {};
  Object.keys(sums).forEach((region) => {
    averages[region] = Math.round((sums[region] / counts[region]) * 100) / 100;
  });
  return averages;
}

function countByRegion(items) {
  const counts = {};
  items.forEach((item) => {
    counts[item.region] = (counts[item.region] || 0) + 1;
  });
  return counts;
}

function buildFeatureCollection() {
  const cropAverages = {};
  TARGET_CROPS.forEach((crop) => {
    cropAverages[crop] = averagePriceByRegion(crop);
  });

  const sellerCounts = countByRegion(SELLER_LISTINGS);
  const buyerCounts = countByRegion(BUYER_REQUESTS);

  const features = REGIONS.map((region) => {
    const coords = REGION_POLYGONS[region.id];
    if (!coords) {
      console.warn(`No polygon found for region "${region.id}" — skipping.`);
      return null;
    }

    const properties = {
      id: region.id,
      name: region.name,
      staples: region.staples.join(", "),
      seller_count: sellerCounts[region.id] || 0,
      buyer_count: buyerCounts[region.id] || 0,
    };

    TARGET_CROPS.forEach((crop) => {
      // null (not 0) when the region doesn't grow this crop, so SLD rules
      // can distinguish "no data" from "a genuinely low price"
      properties[`${crop}_avg_price`] = cropAverages[crop][region.id] ?? null;
    });

    return {
      type: "Feature",
      properties,
      geometry: {
        type: "Polygon",
        coordinates: [coords],
      },
    };
  }).filter(Boolean);

  return {
    type: "FeatureCollection",
    name: "namibia_regions_prices",
    features,
  };
}

function main() {
  const featureCollection = buildFeatureCollection();
  const outDir = path.join(__dirname, "..", "data", "export");
  const outPath = path.join(outDir, "namibia_regions_prices.geojson");

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(featureCollection, null, 2));

  console.log(`Wrote ${featureCollection.features.length} region features to:`);
  console.log(outPath);
  console.log("\nSample feature properties:");
  console.log(JSON.stringify(featureCollection.features[0].properties, null, 2));
  console.log("\nImport this .geojson file into GeoServer as your data source.");
}

main();
