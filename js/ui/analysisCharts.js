import { fmt } from '../core/model.js';

const hasChart = () => typeof window.Chart !== 'undefined' && window.Chart;

export function renderComparisonChart(comparisonData, primaryMeter, controlMeter) {
  const canvas = document.getElementById('comparisonChart');
  if (!canvas || !hasChart() || !controlMeter) return;

  const ctx = canvas.getContext('2d');

  // Уничтожаем предыдущий график
  if (canvas.chart) {
    canvas.chart.destroy();
  }

  const labels = comparisonData.map(d => d.date);
  const primaryConsumption = comparisonData.map(d => d.primaryConsumption);
  const controlConsumption = comparisonData.map(d => d.controlConsumption);
  const primaryCost = comparisonData.map(d => d.primaryCost);
  const controlCost = comparisonData.map(d => d.controlCost);

  canvas.chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: `Основной (${primaryMeter.unit})`,
          data: primaryConsumption,
          backgroundColor: 'rgba(59, 130, 246, 0.7)',
          borderColor: 'rgb(59, 130, 246)',
          borderWidth: 1,
          yAxisID: 'yConsumption'
        },
        {
          label: `Контрольный (${controlMeter.unit})`,
          data: controlConsumption,
          backgroundColor: 'rgba(16, 185, 129, 0.7)',
          borderColor: 'rgb(16, 185, 129)',
          borderWidth: 1,
          yAxisID: 'yConsumption'
        },
        {
          label: 'Основной (₽)',
          data: primaryCost,
          type: 'line',
          borderColor: 'rgb(239, 68, 68)',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          yAxisID: 'yCost'
        },
        {
          label: 'Контрольный (₽)',
          data: controlCost,
          type: 'line',
          borderColor: 'rgb(245, 158, 11)',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          yAxisID: 'yCost'
        }
      ]
    },
    options: {
      responsive: true,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        title: {
          display: true,
          text: 'Сравнение потребления и стоимости',
          font: { size: 16 }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) label += ': ';
              if (context.dataset.label.includes('₽')) {
                label += fmt.money(context.parsed.y);
              } else {
                label += fmt.num(context.parsed.y);
              }
              return label;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'var(--border)' },
          ticks: { color: 'var(--text)' }
        },
        yConsumption: {
          type: 'linear',
          position: 'left',
          title: {
            display: true,
            text: `Потребление (${primaryMeter.unit})`,
            color: 'var(--text)'
          },
          grid: { color: 'var(--border)' },
          ticks: { color: 'var(--text)' }
        },
        yCost: {
          type: 'linear',
          position: 'right',
          title: {
            display: true,
            text: 'Стоимость (₽)',
            color: 'var(--text)'
          },
          grid: { drawOnChartArea: false },
          ticks: { color: 'var(--text)' }
        }
      }
    }
  });
}


export function renderAveragesChart(comparisonData, primaryMeter, controlMeter) {
  const canvas = document.getElementById('averagesChart');
  if (!canvas || !hasChart()) return;

  const ctx = canvas.getContext('2d');

  if (canvas.chart) {
    canvas.chart.destroy();
  }

  const labels = comparisonData.map(d => d.date);

  // Разделяем данные на два графика
  const primaryConsumption = comparisonData.map(d => d.primaryConsumption);
  const controlConsumption = comparisonData.map(d => d.controlConsumption);
  const primaryCost = comparisonData.map(d => d.primaryCost);
  const controlCost = comparisonData.map(d => d.controlCost);

  canvas.chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        // ПОТРЕБЛЕНИЕ
        {
          label: `Основной (${primaryMeter.unit})`,
          data: primaryConsumption,
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 3,
          tension: 0.4,
          yAxisID: 'yConsumption'
        },
        {
          label: `Контрольный (${controlMeter?.unit || primaryMeter.unit})`,
          data: controlConsumption,
          borderColor: 'rgb(16, 185, 129)',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          borderWidth: 3,
          tension: 0.4,
          yAxisID: 'yConsumption',
          // Показываем только если есть контрольный счетчик
          hidden: !controlMeter
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: '📈 Динамика потребления',
          font: { size: 16 }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) label += ': ';
              label += fmt.num(context.parsed.y) + ` ${primaryMeter.unit}`;
              return label;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'var(--border)' },
          ticks: { color: 'var(--text)' }
        },
        yConsumption: {
          type: 'linear',
          position: 'left',
          title: {
            display: true,
            text: `Потребление (${primaryMeter.unit})`,
            color: 'var(--text)'
          },
          grid: { color: 'var(--border)' },
          ticks: { color: 'var(--text)' }
        }
      }
    }
  });
}

export function renderTrendsChart(comparisonData, primaryMeter, controlMeter) {
  const canvas = document.getElementById('trendsChart');
  if (!canvas || !hasChart()) return;

  const ctx = canvas.getContext('2d');

  if (canvas.chart) {
    canvas.chart.destroy();
  }

  const labels = comparisonData.map(d => d.date);

  // Данные для стоимости
  const primaryCost = comparisonData.map(d => d.primaryCost);
  const controlCost = comparisonData.map(d => d.controlCost);

  canvas.chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        // СТОИМОСТЬ
        {
          label: 'Основной (₽)',
          data: primaryCost,
          borderColor: 'rgb(239, 68, 68)',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          borderWidth: 3,
          tension: 0.4,
          yAxisID: 'yCost'
        },
        {
          label: 'Контрольный (₽)',
          data: controlCost,
          borderColor: 'rgb(245, 158, 11)',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          borderWidth: 3,
          tension: 0.4,
          yAxisID: 'yCost',
          // Показываем только если есть контрольный счетчик
          hidden: !controlMeter
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: '💰 Динамика стоимости',
          font: { size: 16 }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) label += ': ';
              label += fmt.money(context.parsed.y);
              return label;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'var(--border)' },
          ticks: { color: 'var(--text)' }
        },
        yCost: {
          type: 'linear',
          position: 'left',
          title: {
            display: true,
            text: 'Стоимость (₽)',
            color: 'var(--text)'
          },
          grid: { color: 'var(--border)' },
          ticks: { color: 'var(--text)' }
        }
      }
    }
  });
}

// НОВЫЙ ГРАФИК: Накопительная экономия


// График динамики потребления
export function renderConsumptionTrendChart(comparisonData, primaryMeter, controlMeter) {
  const canvas = document.getElementById('averagesChart');
  if (!canvas || !hasChart()) return;

  const ctx = canvas.getContext('2d');

  if (canvas.chart) {
    canvas.chart.destroy();
  }

  const labels = comparisonData.map(d => d.date);
  const primaryConsumption = comparisonData.map(d => d.primaryConsumption);
  const controlConsumption = comparisonData.map(d => d.controlConsumption);

  canvas.chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: `Основной (${primaryMeter.unit})`,
          data: primaryConsumption,
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 3,
          tension: 0.4,
          yAxisID: 'y'
        }
      ].concat(controlMeter ? [{
        label: `Контрольный (${controlMeter.unit})`,
        data: controlConsumption,
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderWidth: 3,
        tension: 0.4,
        yAxisID: 'y'
      }] : [])
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: '📈 Динамика потребления',
          font: { size: 16, weight: 'bold' }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) label += ': ';
              label += fmt.num(context.parsed.y) + ` ${primaryMeter.unit}`;
              return label;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'var(--border)' },
          ticks: {
            color: 'var(--text)',
            font: { size: 12 }
          }
        },
        y: {
          type: 'linear',
          position: 'left',
          title: {
            display: true,
            text: `Потребление (${primaryMeter.unit})`,
            color: 'var(--text)',
            font: { weight: 'bold', size: 12 }
          },
          grid: { color: 'var(--border)' },
          ticks: {
            color: 'var(--text)',
            font: { size: 11 }
          }
        }
      }
    }
  });
}

// График динамики стоимости
export function renderCostTrendChart(comparisonData, primaryMeter, controlMeter) {
  const canvas = document.getElementById('comparisonChart');
  if (!canvas || !hasChart()) return;

  const ctx = canvas.getContext('2d');

  if (canvas.chart) {
    canvas.chart.destroy();
  }

  const labels = comparisonData.map(d => d.date);
  const primaryCost = comparisonData.map(d => d.primaryCost);
  const controlCost = comparisonData.map(d => d.controlCost);

  canvas.chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Основной (₽)',
          data: primaryCost,
          borderColor: 'rgb(239, 68, 68)',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          borderWidth: 3,
          tension: 0.4,
          yAxisID: 'y'
        }
      ].concat(controlMeter ? [{
        label: 'Контрольный (₽)',
        data: controlCost,
        borderColor: 'rgb(245, 158, 11)',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        borderWidth: 3,
        tension: 0.4,
        yAxisID: 'y'
      }] : [])
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: '💰 Динамика стоимости',
          font: { size: 16, weight: 'bold' }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) label += ': ';
              label += fmt.money(context.parsed.y);
              return label;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'var(--border)' },
          ticks: {
            color: 'var(--text)',
            font: { size: 12 }
          }
        },
        y: {
          type: 'linear',
          position: 'left',
          title: {
            display: true,
            text: 'Стоимость (₽)',
            color: 'var(--text)',
            font: { weight: 'bold', size: 12 }
          },
          grid: { color: 'var(--border)' },
          ticks: {
            color: 'var(--text)',
            font: { size: 11 }
          }
        }
      }
    }
  });
}



// export function renderCumulativeSavingsChart(comparisonData, primaryMeter, controlMeter) {
//   const canvas = document.getElementById('trendsChart');
//   if (!canvas || !hasChart() || !controlMeter) return;
//
//   const ctx = canvas.getContext('2d');
//
//   if (canvas.chart) {
//     canvas.chart.destroy();
//   }
//
//   const labels = comparisonData.map(d => d.date);
//
//   // Рассчитываем накопительную экономию/перерасход
//   let cumulativeConsumptionDiff = 0;
//   let cumulativeCostDiff = 0;
//
//   const cumulativeConsumptionData = comparisonData.map(item => {
//     cumulativeConsumptionDiff += item.consumptionDiff;
//     return cumulativeConsumptionDiff;
//   });
//
//   const cumulativeCostData = comparisonData.map(item => {
//     cumulativeCostDiff += item.costDiff;
//     return cumulativeCostDiff;
//   });
//
//   // Определяем цвета в зависимости от значений (зеленый для экономии, красный для перерасхода)
//   const consumptionColor = cumulativeConsumptionData[cumulativeConsumptionData.length - 1] <= 0
//     ? 'rgba(16, 185, 129, 0.8)'  // зеленый для экономии
//     : 'rgba(239, 68, 68, 0.8)';  // красный для перерасхода
//
//   const costColor = cumulativeCostData[cumulativeCostData.length - 1] <= 0
//     ? 'rgba(34, 197, 94, 0.8)'   // зеленый для экономии
//     : 'rgba(239, 68, 68, 0.8)';  // красный для перерасхода
//
//   canvas.chart = new Chart(ctx, {
//     type: 'line',
//     data: {
//       labels: labels,
//       datasets: [
//         {
//           label: `Экономия потребления (${primaryMeter.unit})`,
//           data: cumulativeConsumptionData,
//           borderColor: consumptionColor,
//           backgroundColor: consumptionColor.replace('0.8', '0.1'),
//           borderWidth: 3,
//           tension: 0.3,
//           fill: false,
//           yAxisID: 'yConsumption'
//         },
//         {
//           label: 'Экономия стоимости (₽)',
//           data: cumulativeCostData,
//           borderColor: costColor,
//           backgroundColor: costColor.replace('0.8', '0.1'),
//           borderWidth: 3,
//           tension: 0.3,
//           fill: false,
//           yAxisID: 'yCost'
//         }
//       ]
//     },
//     options: {
//       responsive: true,
//       plugins: {
//         title: {
//           display: true,
//           text: '📊 Накопительная экономия/перерасход',
//           font: { size: 16, weight: 'bold' }
//         },
//         tooltip: {
//           callbacks: {
//             label: function(context) {
//               let label = context.dataset.label || '';
//               if (label) label += ': ';
//               const value = context.parsed.y;
//
//               if (context.dataset.label.includes('₽')) {
//                 label += fmt.money(value);
//               } else {
//                 label += fmt.num(value) + ` ${primaryMeter.unit}`;
//               }
//
//               // Добавляем пояснение
//               if (value < 0) {
//                 label += ' (экономия)';
//               } else if (value > 0) {
//                 label += ' (перерасход)';
//               } else {
//                 label += ' (ноль)';
//               }
//
//               return label;
//             }
//           }
//         },
//         annotation: {
//           annotations: {
//             zeroLine: {
//               type: 'line',
//               yMin: 0,
//               yMax: 0,
//               borderColor: 'var(--text)',
//               borderWidth: 2,
//               borderDash: [5, 5]
//             }
//           }
//         }
//       },
//       scales: {
//         x: {
//           grid: { color: 'var(--border)' },
//           ticks: {
//             color: 'var(--text)',
//             font: { size: 12 }
//           }
//         },
//         yConsumption: {
//           type: 'linear',
//           position: 'left',
//           title: {
//             display: true,
//             text: `Экономия потребления (${primaryMeter.unit})`,
//             color: 'var(--text)',
//             font: { weight: 'bold', size: 12 }
//           },
//           grid: { color: 'var(--border)' },
//           ticks: {
//             color: 'var(--text)',
//             font: { size: 11 }
//           }
//         },
//         yCost: {
//           type: 'linear',
//           position: 'right',
//           title: {
//             display: true,
//             text: 'Экономия стоимости (₽)',
//             color: 'var(--text)',
//             font: { weight: 'bold', size: 12 }
//           },
//           grid: { drawOnChartArea: false },
//           ticks: {
//             color: 'var(--text)',
//             font: { size: 11 }
//           }
//         }
//       }
//     }
//   });
// }





// export function renderAveragesChart(comparisonData, primaryMeter, controlMeter) {
//   const canvas = document.getElementById('averagesChart');
//   if (!canvas || !hasChart()) return;
//
//   const ctx = canvas.getContext('2d');
//
//   if (canvas.chart) {
//     canvas.chart.destroy();
//   }
//
//   // Рассчитываем средние значения по периодам
//   const periods = [];
//   const avgPrimaryConsumption = [];
//   const avgPrimaryCost = [];
//   const avgControlConsumption = [];
//   const avgControlCost = [];
//
//   // Группируем по неделям или месяцам в зависимости от количества данных
//   const groupBy = comparisonData.length > 30 ? 'month' : 'week';
//
//   const groupedData = groupDataByPeriod(comparisonData, groupBy);
//
//   Object.entries(groupedData).forEach(([period, data]) => {
//     periods.push(period);
//
//     const primaryAvgConsumption = data.reduce((sum, item) => sum + item.primaryConsumption, 0) / data.length;
//     const primaryAvgCost = data.reduce((sum, item) => sum + item.primaryCost, 0) / data.length;
//
//     avgPrimaryConsumption.push(primaryAvgConsumption);
//     avgPrimaryCost.push(primaryAvgCost);
//
//     if (controlMeter) {
//       const controlAvgConsumption = data.reduce((sum, item) => sum + item.controlConsumption, 0) / data.length;
//       const controlAvgCost = data.reduce((sum, item) => sum + item.controlCost, 0) / data.length;
//       avgControlConsumption.push(controlAvgConsumption);
//       avgControlCost.push(controlAvgCost);
//     }
//   });
//
//   canvas.chart = new Chart(ctx, {
//     type: 'bar',
//     data: {
//       labels: periods,
//       datasets: [
//         {
//           label: `Среднее потребление (${primaryMeter.unit})`,
//           data: avgPrimaryConsumption,
//           backgroundColor: 'rgba(99, 102, 241, 0.8)',
//           borderColor: 'rgb(99, 102, 241)',
//           borderWidth: 1
//         },
//         {
//           label: 'Средняя стоимость (₽)',
//           data: avgPrimaryCost,
//           type: 'line',
//           borderColor: 'rgb(239, 68, 68)',
//           backgroundColor: 'rgba(239, 68, 68, 0.1)',
//           borderWidth: 3,
//           tension: 0.4,
//           yAxisID: 'y1'
//         }
//       ].concat(controlMeter ? [
//         {
//           label: `Контрольный среднее (${controlMeter.unit})`,
//           data: avgControlConsumption,
//           backgroundColor: 'rgba(16, 185, 129, 0.6)',
//           borderColor: 'rgb(16, 185, 129)',
//           borderWidth: 1
//         },
//         {
//           label: 'Контрольный стоимость (₽)',
//           data: avgControlCost,
//           type: 'line',
//           borderColor: 'rgb(245, 158, 11)',
//           backgroundColor: 'rgba(245, 158, 11, 0.1)',
//           borderWidth: 2,
//           tension: 0.4,
//           yAxisID: 'y1'
//         }
//       ] : [])
//     },
//     options: {
//       responsive: true,
//       plugins: {
//         title: {
//           display: true,
//           text: `Средние значения по ${groupBy === 'month' ? 'месяцам' : 'неделям'}`,
//           font: { size: 16 }
//         },
//         tooltip: {
//           callbacks: {
//             label: function(context) {
//               let label = context.dataset.label || '';
//               if (label) label += ': ';
//               if (context.dataset.label.includes('₽')) {
//                 label += fmt.money(context.parsed.y);
//               } else {
//                 label += fmt.num(context.parsed.y, 1);
//               }
//               return label;
//             }
//           }
//         }
//       },
//       scales: {
//         x: {
//           grid: { color: 'var(--border)' },
//           ticks: { color: 'var(--muted)' }
//         },
//         y: {
//           title: {
//             display: true,
//             text: `Потребление (${primaryMeter.unit})`,
//             color: 'var(--muted)'
//           },
//           grid: { color: 'var(--border)' },
//           ticks: { color: 'var(--muted)' }
//         },
//         y1: {
//           type: 'linear',
//           position: 'right',
//           title: {
//             display: true,
//             text: 'Стоимость (₽)',
//             color: 'var(--muted)'
//           },
//           grid: { drawOnChartArea: false },
//           ticks: { color: 'var(--muted)' }
//         }
//       }
//     }
//   });
// }

// export function renderTrendsChart(comparisonData, primaryMeter, controlMeter) {
//   const canvas = document.getElementById('trendsChart');
//   if (!canvas || !hasChart()) return;
//
//   const ctx = canvas.getContext('2d');
//
//   if (canvas.chart) {
//     canvas.chart.destroy();
//   }
//
//   const labels = comparisonData.map(d => d.date);
//   const consumptionDiffs = comparisonData.map(d => d.consumptionDiff);
//   const costDiffs = comparisonData.map(d => d.costDiff);
//
//   // Скользящее среднее для сглаживания трендов
//   const smoothConsumptionDiffs = movingAverage(consumptionDiffs, 3);
//   const smoothCostDiffs = movingAverage(costDiffs, 3);
//
//   canvas.chart = new Chart(ctx, {
//     type: 'line',
//     data: {
//       labels: labels,
//       datasets: [
//         {
//           label: 'Разница в потреблении',
//           data: consumptionDiffs,
//           borderColor: 'rgba(59, 130, 246, 0.5)',
//           backgroundColor: 'rgba(59, 130, 246, 0.1)',
//           borderWidth: 1,
//           pointRadius: 2,
//           yAxisID: 'yConsumption'
//         },
//         {
//           label: 'Тренд потребления',
//           data: smoothConsumptionDiffs,
//           borderColor: 'rgb(59, 130, 246)',
//           backgroundColor: 'transparent',
//           borderWidth: 3,
//           pointRadius: 0,
//           tension: 0.4,
//           yAxisID: 'yConsumption'
//         },
//         {
//           label: 'Разница в стоимости',
//           data: costDiffs,
//           borderColor: 'rgba(239, 68, 68, 0.5)',
//           backgroundColor: 'rgba(239, 68, 68, 0.1)',
//           borderWidth: 1,
//           pointRadius: 2,
//           yAxisID: 'yCost'
//         },
//         {
//           label: 'Тренд стоимости',
//           data: smoothCostDiffs,
//           borderColor: 'rgb(239, 68, 68)',
//           backgroundColor: 'transparent',
//           borderWidth: 3,
//           pointRadius: 0,
//           tension: 0.4,
//           yAxisID: 'yCost'
//         }
//       ]
//     },
//     options: {
//       responsive: true,
//       plugins: {
//         title: {
//           display: true,
//           text: 'Тренды экономии/перерасхода',
//           font: { size: 16 }
//         },
//         annotation: {
//           annotations: {
//             line1: {
//               type: 'line',
//               yMin: 0,
//               yMax: 0,
//               borderColor: 'var(--muted)',
//               borderWidth: 2,
//               borderDash: [5, 5]
//             }
//           }
//         }
//       },
//       scales: {
//         x: {
//           grid: { color: 'var(--border)' },
//           ticks: { color: 'var(--muted)' }
//         },
//         yConsumption: {
//           type: 'linear',
//           position: 'left',
//           title: {
//             display: true,
//             text: `Разница потребления (${primaryMeter.unit})`,
//             color: 'var(--muted)'
//           },
//           grid: { color: 'var(--border)' },
//           ticks: { color: 'var(--muted)' }
//         },
//         yCost: {
//           type: 'linear',
//           position: 'right',
//           title: {
//             display: true,
//             text: 'Разница стоимости (₽)',
//             color: 'var(--muted)'
//           },
//           grid: { drawOnChartArea: false },
//           ticks: { color: 'var(--muted)' }
//         }
//       }
//     }
//   });
// }


export function renderDetailedComparisonChart(comparisonData, primaryMeter, controlMeter) {
  const canvas = document.getElementById('detailedComparisonChart');
  if (!canvas || !hasChart()) return;

  const ctx = canvas.getContext('2d');

  if (canvas.chart) {
    canvas.chart.destroy();
  }

  const labels = comparisonData.map(d => d.date);

  // Данные для графика
  const primaryConsumption = comparisonData.map(d => d.primaryConsumption);
  const controlConsumption = comparisonData.map(d => d.controlConsumption);
  const primaryCost = comparisonData.map(d => d.primaryCost);
  const controlCost = comparisonData.map(d => d.controlCost);
  const consumptionDiff = comparisonData.map(d => d.consumptionDiff);
  const costDiff = comparisonData.map(d => d.costDiff);

  canvas.chart = new Chart(ctx, {
    type: 'bar', // Основной тип - столбцы
    data: {
      labels: labels,
      datasets: [
        // СТОИМОСТЬ - СТОЛБЦЫ
        {
          label: 'Основной (₽)',
          data: primaryCost,
          backgroundColor: 'rgba(239, 68, 68, 0.7)',
          borderColor: 'rgb(239, 68, 68)',
          borderWidth: 1,
          yAxisID: 'yCost'
        },
        {
          label: 'Контрольный (₽)',
          data: controlCost,
          backgroundColor: 'rgba(245, 158, 11, 0.7)',
          borderColor: 'rgb(245, 158, 11)',
          borderWidth: 1,
          yAxisID: 'yCost'
        },
        // ПОТРЕБЛЕНИЕ - ЛИНИИ
        {
          label: `Основной (${primaryMeter.unit})`,
          data: primaryConsumption,
          type: 'line',
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 3,
          tension: 0.4,
          yAxisID: 'yConsumption'
        },
        {
          label: `Контрольный (${controlMeter.unit})`,
          data: controlConsumption,
          type: 'line',
          borderColor: 'rgb(16, 185, 129)',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          borderWidth: 3,
          tension: 0.4,
          yAxisID: 'yConsumption'
        },
        // РАЗНИЦЫ - ПУНКТИРНЫЕ ЛИНИИ
        {
          label: 'Разница потребления',
          data: consumptionDiff,
          type: 'line',
          borderColor: 'rgba(139, 92, 246, 0.8)',
          backgroundColor: 'rgba(139, 92, 246, 0.1)',
          borderWidth: 2,
          borderDash: [5, 5],
          pointRadius: 0,
          yAxisID: 'yDiff'
        },
        {
          label: 'Разница стоимости',
          data: costDiff,
          type: 'line',
          borderColor: 'rgba(236, 72, 153, 0.8)',
          backgroundColor: 'rgba(236, 72, 153, 0.1)',
          borderWidth: 2,
          borderDash: [5, 5],
          pointRadius: 0,
          yAxisID: 'yDiffCost'
        }
      ]
    },
    options: {
      responsive: true,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        title: {
          display: true,
          text: 'Детальное сравнение всех показателей',
          font: { size: 16 }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) label += ': ';
              if (context.dataset.label.includes('₽')) {
                label += fmt.money(context.parsed.y);
              } else if (context.dataset.label.includes('Разница')) {
                label += fmt.num(context.parsed.y);
                if (context.dataset.label.includes('стоимости')) {
                  label += ' ₽';
                } else {
                  label += ` ${primaryMeter.unit}`;
                }
              } else {
                label += fmt.num(context.parsed.y);
              }
              return label;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'var(--border)' },
          ticks: { color: 'var(--muted)' }
        },
        yConsumption: {
          type: 'linear',
          position: 'left',
          title: {
            display: true,
            text: `Потребление (${primaryMeter.unit})`,
            color: 'var(--muted)'
          },
          grid: { color: 'var(--border)' },
          ticks: { color: 'var(--muted)' }
        },
        yCost: {
          type: 'linear',
          position: 'right',
          title: {
            display: true,
            text: 'Стоимость (₽)',
            color: 'var(--muted)'
          },
          grid: { drawOnChartArea: false },
          ticks: { color: 'var(--muted)' },
          offset: true
        },
        yDiff: {
          type: 'linear',
          position: 'left',
          title: {
            display: true,
            text: `Разница потребления (${primaryMeter.unit})`,
            color: 'var(--muted)'
          },
          grid: { drawOnChartArea: false },
          ticks: { color: 'var(--muted)' },
          display: false
        },
        yDiffCost: {
          type: 'linear',
          position: 'right',
          title: {
            display: true,
            text: 'Разница стоимости (₽)',
            color: 'var(--muted)'
          },
          grid: { drawOnChartArea: false },
          ticks: { color: 'var(--muted)' },
          display: false
        }
      }
    }
  });
}


// График накопительной экономии
export function renderCumulativeSavingsChart(comparisonData, primaryMeter, controlMeter) {
  const canvas = document.getElementById('trendsChart');
  if (!canvas || !hasChart() || !controlMeter) return;

  const ctx = canvas.getContext('2d');

  if (canvas.chart) {
    canvas.chart.destroy();
  }

  const labels = comparisonData.map(d => d.date);

  // Рассчитываем накопительную экономию/перерасход
  let cumulativeConsumptionDiff = 0;
  let cumulativeCostDiff = 0;

  const cumulativeConsumptionData = comparisonData.map(item => {
    cumulativeConsumptionDiff += item.consumptionDiff;
    return cumulativeConsumptionDiff;
  });

  const cumulativeCostData = comparisonData.map(item => {
    cumulativeCostDiff += item.costDiff;
    return cumulativeCostDiff;
  });

  canvas.chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: `Накопительная экономия потребления (${primaryMeter.unit})`,
          data: cumulativeConsumptionData,
          borderColor: 'rgba(59, 130, 246, 0.8)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 3,
          tension: 0.3,
          fill: false,
          yAxisID: 'yConsumption'
        },
        {
          label: 'Накопительная экономия стоимости (₽)',
          data: cumulativeCostData,
          borderColor: 'rgba(239, 68, 68, 0.8)',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          borderWidth: 3,
          tension: 0.3,
          fill: false,
          yAxisID: 'yCost'
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: '📊 Накопительная экономия/перерасход',
          font: { size: 16, weight: 'bold' }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) label += ': ';
              const value = context.parsed.y;

              if (context.dataset.label.includes('₽')) {
                label += fmt.money(value);
              } else {
                label += fmt.num(value) + ` ${primaryMeter.unit}`;
              }

              // Добавляем пояснение
              if (value < 0) {
                label += ' (экономия)';
              } else if (value > 0) {
                label += ' (перерасход)';
              }

              return label;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'var(--border)' },
          ticks: {
            color: 'var(--text)',
            font: { size: 12 }
          }
        },
        yConsumption: {
          type: 'linear',
          position: 'left',
          title: {
            display: true,
            text: `Экономия потребления (${primaryMeter.unit})`,
            color: 'var(--text)',
            font: { weight: 'bold', size: 12 }
          },
          grid: { color: 'var(--border)' },
          ticks: {
            color: 'var(--text)',
            font: { size: 11 }
          }
        },
        yCost: {
          type: 'linear',
          position: 'right',
          title: {
            display: true,
            text: 'Экономия стоимости (₽)',
            color: 'var(--text)',
            font: { weight: 'bold', size: 12 }
          },
          grid: { drawOnChartArea: false },
          ticks: {
            color: 'var(--text)',
            font: { size: 11 }
          }
        }
      }
    }
  });
}

// Сводный график когда нет контрольного счетчика
export function renderSummaryChart(comparisonData, primaryMeter) {
  const canvas = document.getElementById('trendsChart');
  if (!canvas || !hasChart()) return;

  const ctx = canvas.getContext('2d');

  if (canvas.chart) {
    canvas.chart.destroy();
  }

  const labels = comparisonData.map(d => d.date);
  const primaryConsumption = comparisonData.map(d => d.primaryConsumption);
  const primaryCost = comparisonData.map(d => d.primaryCost);

  canvas.chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: `Потребление (${primaryMeter.unit})`,
          data: primaryConsumption,
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 3,
          tension: 0.4,
          yAxisID: 'yConsumption'
        },
        {
          label: 'Стоимость (₽)',
          data: primaryCost,
          borderColor: 'rgb(239, 68, 68)',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          borderWidth: 3,
          tension: 0.4,
          yAxisID: 'yCost'
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: '📊 Сводные показатели',
          font: { size: 16, weight: 'bold' }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) label += ': ';
              if (context.dataset.label.includes('₽')) {
                label += fmt.money(context.parsed.y);
              } else {
                label += fmt.num(context.parsed.y) + ` ${primaryMeter.unit}`;
              }
              return label;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'var(--border)' },
          ticks: {
            color: 'var(--text)',
            font: { size: 12 }
          }
        },
        yConsumption: {
          type: 'linear',
          position: 'left',
          title: {
            display: true,
            text: `Потребление (${primaryMeter.unit})`,
            color: 'var(--text)',
            font: { weight: 'bold', size: 12 }
          },
          grid: { color: 'var(--border)' },
          ticks: {
            color: 'var(--text)',
            font: { size: 11 }
          }
        },
        yCost: {
          type: 'linear',
          position: 'right',
          title: {
            display: true,
            text: 'Стоимость (₽)',
            color: 'var(--text)',
            font: { weight: 'bold', size: 12 }
          },
          grid: { drawOnChartArea: false },
          ticks: {
            color: 'var(--text)',
            font: { size: 11 }
          }
        }
      }
    }
  });
}


// export function renderDetailedComparisonChart(comparisonData, primaryMeter, controlMeter) {
//   const canvas = document.getElementById('detailedComparisonChart');
//   if (!canvas || !hasChart()) return;
//
//   const ctx = canvas.getContext('2d');
//
//   if (canvas.chart) {
//     canvas.chart.destroy();
//   }
//
//   const labels = comparisonData.map(d => d.date);
//
//   // Данные для графика
//   const primaryConsumption = comparisonData.map(d => d.primaryConsumption);
//   const controlConsumption = comparisonData.map(d => d.controlConsumption);
//   const primaryCost = comparisonData.map(d => d.primaryCost);
//   const controlCost = comparisonData.map(d => d.controlCost);
//   const consumptionDiff = comparisonData.map(d => d.consumptionDiff);
//   const costDiff = comparisonData.map(d => d.costDiff);
//
//   canvas.chart = new Chart(ctx, {
//     type: 'bar',
//     data: {
//       labels: labels,
//       datasets: [
//         {
//           label: `Основной (${primaryMeter.unit})`,
//           data: primaryConsumption,
//           backgroundColor: 'rgba(59, 130, 246, 0.7)',
//           borderColor: 'rgb(59, 130, 246)',
//           borderWidth: 1,
//           yAxisID: 'yConsumption'
//         },
//         {
//           label: `Контрольный (${controlMeter.unit})`,
//           data: controlConsumption,
//           backgroundColor: 'rgba(16, 185, 129, 0.7)',
//           borderColor: 'rgb(16, 185, 129)',
//           borderWidth: 1,
//           yAxisID: 'yConsumption'
//         },
//         {
//           label: 'Основной (₽)',
//           data: primaryCost,
//           type: 'line',
//           borderColor: 'rgb(239, 68, 68)',
//           backgroundColor: 'rgba(239, 68, 68, 0.1)',
//           borderWidth: 3,
//           tension: 0.4,
//           yAxisID: 'yCost'
//         },
//         {
//           label: 'Контрольный (₽)',
//           data: controlCost,
//           type: 'line',
//           borderColor: 'rgb(245, 158, 11)',
//           backgroundColor: 'rgba(245, 158, 11, 0.1)',
//           borderWidth: 3,
//           tension: 0.4,
//           yAxisID: 'yCost'
//         },
//         {
//           label: 'Разница потребления',
//           data: consumptionDiff,
//           type: 'line',
//           borderColor: 'rgba(139, 92, 246, 0.8)',
//           backgroundColor: 'rgba(139, 92, 246, 0.1)',
//           borderWidth: 2,
//           borderDash: [5, 5],
//           pointRadius: 0,
//           yAxisID: 'yDiff'
//         },
//         {
//           label: 'Разница стоимости',
//           data: costDiff,
//           type: 'line',
//           borderColor: 'rgba(236, 72, 153, 0.8)',
//           backgroundColor: 'rgba(236, 72, 153, 0.1)',
//           borderWidth: 2,
//           borderDash: [5, 5],
//           pointRadius: 0,
//           yAxisID: 'yDiffCost'
//         }
//       ]
//     },
//     options: {
//       responsive: true,
//       interaction: {
//         mode: 'index',
//         intersect: false,
//       },
//       plugins: {
//         title: {
//           display: true,
//           text: 'Детальное сравнение всех показателей',
//           font: { size: 16 }
//         },
//         tooltip: {
//           callbacks: {
//             label: function(context) {
//               let label = context.dataset.label || '';
//               if (label) label += ': ';
//               if (context.dataset.label.includes('₽')) {
//                 label += fmt.money(context.parsed.y);
//               } else if (context.dataset.label.includes('Разница')) {
//                 label += fmt.num(context.parsed.y);
//                 if (context.dataset.label.includes('стоимости')) {
//                   label += ' ₽';
//                 } else {
//                   label += ` ${primaryMeter.unit}`;
//                 }
//               } else {
//                 label += fmt.num(context.parsed.y);
//               }
//               return label;
//             }
//           }
//         }
//       },
//       scales: {
//         x: {
//           grid: { color: 'var(--border)' },
//           ticks: { color: 'var(--muted)' }
//         },
//         yConsumption: {
//           type: 'linear',
//           position: 'left',
//           title: {
//             display: true,
//             text: `Потребление (${primaryMeter.unit})`,
//             color: 'var(--muted)'
//           },
//           grid: { color: 'var(--border)' },
//           ticks: { color: 'var(--muted)' }
//         },
//         yCost: {
//           type: 'linear',
//           position: 'right',
//           title: {
//             display: true,
//             text: 'Стоимость (₽)',
//             color: 'var(--muted)'
//           },
//           grid: { drawOnChartArea: false },
//           ticks: { color: 'var(--muted)' },
//           offset: true
//         },
//         yDiff: {
//           type: 'linear',
//           position: 'left',
//           title: {
//             display: true,
//             text: `Разница потребления (${primaryMeter.unit})`,
//             color: 'var(--muted)'
//           },
//           grid: { drawOnChartArea: false },
//           ticks: { color: 'var(--muted)' },
//           display: false // Скрываем, чтобы не перегружать график
//         },
//         yDiffCost: {
//           type: 'linear',
//           position: 'right',
//           title: {
//             display: true,
//             text: 'Разница стоимости (₽)',
//             color: 'var(--muted)'
//           },
//           grid: { drawOnChartArea: false },
//           ticks: { color: 'var(--muted)' },
//           display: false // Скрываем, чтобы не перегружать график
//         }
//       }
//     }
//   });
// }

// Вспомогательные функции
function groupDataByPeriod(data, periodType) {
  const grouped = {};

  data.forEach(item => {
    const date = new Date(item.date);
    let key;

    if (periodType === 'month') {
      key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    } else {
      // Группировка по неделям
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      key = weekStart.toISOString().slice(0, 10);
    }

    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(item);
  });

  return grouped;
}

function movingAverage(data, windowSize) {
  return data.map((_, index, arr) => {
    const start = Math.max(0, index - Math.floor(windowSize / 2));
    const end = Math.min(arr.length, index + Math.floor(windowSize / 2) + 1);
    const window = arr.slice(start, end);
    return window.reduce((sum, val) => sum + val, 0) / window.length;
  });
}

// export { renderComparisonChart, renderAveragesChart, renderTrendsChart, renderDetailedComparisonChart };