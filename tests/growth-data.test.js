const fs = require("fs");

const source = fs.readFileSync("app.js", "utf8");
const dataText = source.match(/const DATA = ([\s\S]*?);\n\nconst PERCENTILES/)[1];
const percentileText = source.match(/const PERCENTILES = (\[[^\]]+\])/)[1];
const DATA = Function(`return (${dataText})`)();
const PERCENTILES = Function(`return (${percentileText})`)();

function ageInMonths(years, months) {
  if (!Number.isInteger(years) || !Number.isInteger(months) || months < 0 || months > 11) {
    return Number.NaN;
  }
  return years * 12 + months;
}

function formatAge(months) {
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  if (years === 0) return `${remainingMonths}个月`;
  if (remainingMonths === 0) return `${years}岁`;
  return `${years}岁${remainingMonths}个月`;
}

function interpolateRows(rows, months) {
  const upperIndex = rows.findIndex((row) => row[0] >= months);
  if (upperIndex <= 0) return rows[0];
  const lower = rows[upperIndex - 1];
  const upper = rows[upperIndex];
  const ratio = (months - lower[0]) / (upper[0] - lower[0]);
  return lower.map((value, index) => index === 0 ? months : value + (upper[index] - value) * ratio);
}

function estimatePercentile(rows, months, value) {
  const row = interpolateRows(rows, months);
  const values = row.slice(1);
  if (value <= values[0]) return Math.max(1, Math.round((value / values[0]) * 3));
  if (value >= values.at(-1)) return Math.min(99, Math.round(97 + ((value - values.at(-1)) / values.at(-1)) * 10));

  for (let i = 0; i < values.length - 1; i += 1) {
    if (value >= values[i] && value <= values[i + 1]) {
      const span = values[i + 1] - values[i];
      const ratio = (value - values[i]) / span;
      return Math.round(PERCENTILES[i] + ratio * (PERCENTILES[i + 1] - PERCENTILES[i]));
    }
  }
  return 50;
}

function assertEqual(actual, expected, label) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`);
  }
}

assertEqual(estimatePercentile(DATA.girl.weight, 10, 9), 50, "girl 10mo 9kg");
assertEqual(estimatePercentile(DATA.girl.height, 10, 74.5), 75, "girl 10mo 74.5cm");
assertEqual(ageInMonths(0, 10), 10, "0y10m age");
assertEqual(ageInMonths(6, 9), 81, "6y9m age");
assertEqual(formatAge(10), "10个月", "format 10mo");
assertEqual(formatAge(24), "2岁", "format 24mo");
assertEqual(formatAge(31), "2岁7个月", "format 31mo");
assertEqual(DATA.girl.weight.length, 44, "girl weight row count");
assertEqual(DATA.girl.height.length, 44, "girl height row count");
assertEqual(DATA.boy.weight.length, 44, "boy weight row count");
assertEqual(DATA.boy.height.length, 44, "boy height row count");

console.log("growth data tests passed");
