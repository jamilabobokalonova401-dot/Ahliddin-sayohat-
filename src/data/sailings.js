export const MAINLAND = 'mainland';

const RAW_LEGS = [
  ['mainland', 'dulse', 40, 12],
  ['lornwick', 'dulse', 20, 8],
  ['irren', 'dulse', 55, 15],
  ['corren', 'dulse', 80, 20],
  ['vey-fell', 'dulse', 30, 10],
  ['mainland', 'tarra', 45, 13],
  ['lornwick', 'tarra', 30, 10],
  ['irren', 'tarra', 25, 9],
  ['corren', 'tarra', 30, 10],
  ['vey-fell', 'tarra', 25, 9],
  ['dulse', 'tarra', 45, 13],
  ['mainland', 'holm', 85, 21],
  ['lornwick', 'holm', 75, 19],
  ['irren', 'holm', 35, 11],
  ['corren', 'holm', 30, 10],
  ['vey-fell', 'holm', 65, 17],
  ['dulse', 'holm', 95, 23],
  ['tarra', 'holm', 50, 14],
  ['mainland', 'brack', 50, 14],
  ['lornwick', 'brack', 70, 18],
  ['irren', 'brack', 70, 18],
  ['corren', 'brack', 25, 9],
  ['vey-fell', 'brack', 30, 10],
  ['dulse', 'brack', 65, 17],
  ['tarra', 'brack', 40, 12],
  ['holm', 'brack', 55, 15],
  ['mainland', 'lornwick', 35, 12],
  ['mainland', 'irren', 70, 18],
  ['mainland', 'corren', 50, 14],
  ['mainland', 'vey-fell', 25, 9],
  ['lornwick', 'irren', 40, 10],
  ['lornwick', 'corren', 65, 15],
  ['lornwick', 'vey-fell', 45, 11],
  ['irren', 'corren', 30, 8],
  ['irren', 'vey-fell', 75, 17],
  ['corren', 'vey-fell', 35, 9],
];

export const SAILINGS = Object.fromEntries(
  RAW_LEGS.flatMap(([a, b, minutes, fare]) => [
    [`${a}::${b}`, { minutes, fare }],
    [`${b}::${a}`, { minutes, fare }],
  ])
);

export function getSailing(from, to) {
  return SAILINGS[`${from}::${to}`] || { minutes: 0, fare: 0 };
}

export function formatMinutes(totalMinutes) {
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs === 0) return `${mins} daq`;
  if (mins === 0) return `${hrs} soat`;
  return `${hrs} soat ${mins} daq`;
}
