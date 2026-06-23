const DATA = {
  girl: {
    weight: [
      [0, 2.4, 2.8, 3.2, 3.7, 4.2], [3, 4.6, 5.4, 6.0, 6.9, 7.8],
      [6, 5.8, 6.7, 7.3, 8.2, 9.3], [9, 6.6, 7.5, 8.2, 9.3, 10.5],
      [12, 7.1, 8.1, 8.9, 10.1, 11.5], [18, 8.1, 9.1, 10.2, 11.6, 13.2],
      [24, 9.0, 10.1, 11.5, 13.0, 14.8], [36, 10.8, 12.1, 13.9, 15.9, 18.1],
      [48, 12.3, 14.0, 16.1, 18.5, 21.5], [60, 14.0, 15.8, 18.2, 21.2, 24.9]
    ],
    height: [
      [0, 45.6, 47.3, 49.1, 51.0, 52.7], [3, 55.8, 58.0, 59.8, 62.1, 64.0],
      [6, 61.2, 63.5, 65.7, 68.0, 70.3], [9, 65.3, 67.7, 70.1, 72.6, 75.0],
      [12, 68.9, 71.4, 74.0, 76.6, 79.2], [18, 74.9, 77.8, 80.7, 83.8, 86.5],
      [24, 80.0, 83.2, 86.4, 89.6, 92.9], [36, 87.4, 91.2, 95.1, 99.0, 102.7],
      [48, 94.1, 98.4, 102.7, 107.0, 111.3], [60, 100.1, 104.7, 109.4, 114.0, 118.9]
    ]
  },
  boy: {
    weight: [
      [0, 2.5, 2.9, 3.3, 3.9, 4.4], [3, 5.1, 5.8, 6.4, 7.2, 8.0],
      [6, 6.4, 7.1, 7.9, 8.8, 9.8], [9, 7.2, 8.0, 8.9, 9.9, 11.0],
      [12, 7.8, 8.7, 9.6, 10.8, 12.0], [18, 8.8, 9.8, 10.9, 12.3, 13.7],
      [24, 9.7, 10.8, 12.2, 13.6, 15.3], [36, 11.3, 12.7, 14.3, 16.2, 18.3],
      [48, 12.7, 14.4, 16.3, 18.6, 21.2], [60, 14.1, 16.0, 18.3, 21.0, 24.2]
    ],
    height: [
      [0, 46.3, 48.0, 49.9, 51.8, 53.4], [3, 57.6, 59.8, 61.4, 63.7, 65.5],
      [6, 63.3, 65.5, 67.6, 70.0, 72.0], [9, 67.7, 70.0, 72.0, 74.5, 76.6],
      [12, 71.0, 73.4, 75.7, 78.4, 80.5], [18, 76.9, 79.6, 82.3, 85.4, 88.2],
      [24, 82.1, 85.1, 88.0, 91.5, 94.6], [36, 89.7, 93.5, 96.9, 101.2, 105.0],
      [48, 96.1, 100.2, 103.3, 108.0, 112.3], [60, 102.0, 106.1, 110.0, 115.2, 119.9]
    ]
  }
};

const PERCENTILES = [3, 15, 50, 85, 97];
const today = new Date().toISOString().slice(0, 10);
document.querySelector("#measure-date").value = today;

document.querySelector("#growth-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const birth = new Date(document.querySelector("#birth-date").value);
  const measured = new Date(document.querySelector("#measure-date").value);
  const sex = document.querySelector("input[name='sex']:checked").value;
  const weight = Number(document.querySelector("#weight").value);
  const height = Number(document.querySelector("#height").value);
  const months = ageInMonths(birth, measured);

  if (!Number.isFinite(months) || months < 0 || months > 60) {
    renderError("目前支持 0 到 60 个月宝宝的估算，请检查出生日期和测量日期。");
    return;
  }

  const weightPercentile = estimatePercentile(DATA[sex].weight, months, weight);
  const heightPercentile = estimatePercentile(DATA[sex].height, months, height);
  renderResult(months, weightPercentile, heightPercentile);
});

function ageInMonths(birth, measured) {
  const days = (measured - birth) / 86400000;
  return days / 30.4375;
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

function renderResult(months, weightPercentile, heightPercentile) {
  const fullMonths = Math.floor(months);
  const extraDays = Math.round((months - fullMonths) * 30.4375);
  document.querySelector("#age-text").textContent = `${fullMonths}个月${extraDays}天`;
  setMetric("weight", weightPercentile);
  setMetric("height", heightPercentile);
  document.querySelector("#summary").textContent = buildSummary(weightPercentile, heightPercentile);
}

function setMetric(name, percentile) {
  document.querySelector(`#${name}-percentile`).textContent = `P${percentile}`;
  document.querySelector(`#${name}-bar`).style.width = `${percentile}%`;
}

function buildSummary(weight, height) {
  const balance = Math.abs(weight - height);
  const position = Math.round((weight + height) / 2);
  if (position < 10) {
    return "宝宝现在在比较小巧的区间里，像一颗认真发芽的小种子。请继续关注吃奶、睡眠、精神状态和连续增长趋势；只要曲线稳定往前走，每一点进步都值得被看见。";
  }
  if (position > 90) {
    return "宝宝目前处在很拔尖的区间，成长能量相当充沛。继续保持规律作息和均衡喂养，关注舒适度和运动发展就好，长得好也要长得自在。";
  }
  if (balance > 35) {
    return "宝宝的身高和体重百分位有一些差距，这并不等于不好，更像是在提醒我们多看连续趋势。现在最重要的是稳定记录、温柔观察，把每次测量连成一条更有意义的成长线。";
  }
  return "宝宝的身高和体重都在常见范围里，整体节奏挺稳。今天的数据像一张小小的成长明信片：不需要和别人比赛，宝宝正在按自己的速度认真长大。";
}

function renderError(message) {
  document.querySelector("#age-text").textContent = "需要检查";
  document.querySelector("#summary").textContent = message;
  setMetric("weight", 0);
  setMetric("height", 0);
}
