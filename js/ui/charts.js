// js/ui/charts.js
import { $ } from './dom.js';

const hasChart = () => typeof window.Chart !== 'undefined' && window.Chart;
const safeChart = (canvas, cfg) => (hasChart() && canvas) ? new Chart(canvas, cfg) : null;

let mainChart = null;

const fmt = {
  money: n => Number(n || 0).toLocaleString('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2 }),
  num: (n, d = 2) => Number(n || 0).toLocaleString('ru-RU', { maximumFractionDigits: d })
};

export function renderMainChart({ meter, rows }) {
  const canvas = $('mainChart');
  if (mainChart) {
    mainChart.destroy();
    mainChart = null;
  }

  if (!meter || !rows.length) {
    $('chartTitle').textContent = 'График потребления';
    $('chartSub').textContent = 'Нет данных для отображения';
    return;
  }

  // Сортируем по возрастанию даты для графика
  const sortedRows = [...rows].sort((a, b) => a.date.localeCompare(b.date));

  const labels = sortedRows.map(r => r.date);
  const isElectric = rows[0]?.isElectric;

  $('chartTitle').textContent = `График потребления (${meter.unit})`;
  $('chartSub').textContent = 'Потребление и стоимость за период';

  if (isElectric) {
    // Для электрики: линии - потребление, столбцы - стоимость
    const dayData = sortedRows.map(r => r.day?.delta || 0);
    const nightData = sortedRows.map(r => r.night?.delta || 0);
    const totalConsumption = sortedRows.map(r => r.totalQty || 0);
    const totalCost = sortedRows.map(r => r.totalCost || 0);

    mainChart = safeChart(canvas, {
      data: {
        labels,
        datasets: [
          {
            type: 'line',
            label: 'День',
            data: dayData,
            borderColor: 'rgba(255, 159, 64, 1)',
            backgroundColor: 'rgba(255, 159, 64, 0.1)',
            borderWidth: 3,
            tension: 0.4,
            yAxisID: 'yConsumption'
          },
          {
            type: 'line',
            label: 'Ночь',
            data: nightData,
            borderColor: 'rgba(54, 162, 235, 1)',
            backgroundColor: 'rgba(54, 162, 235, 0.1)',
            borderWidth: 3,
            tension: 0.4,
            yAxisID: 'yConsumption'
          },
          {
            type: 'line',
            label: `Итого (${meter.unit})`,
            data: totalConsumption,
            borderColor: 'rgba(255, 99, 132, 1)',
            backgroundColor: 'rgba(255, 99, 132, 0.1)',
            borderWidth: 4,
            tension: 0.4,
            yAxisID: 'yConsumption'
          },
          {
            type: 'bar',
            label: 'Сумма ₽',
            data: totalCost,
            backgroundColor: 'rgba(75, 192, 192, 0.7)',
            borderColor: 'rgba(75, 192, 192, 1)',
            borderWidth: 1,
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
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: function(context) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.dataset.label.includes('₽')) {
                  label += fmt.money(context.parsed.y);
                } else {
                  label += fmt.num(context.parsed.y) + (context.dataset.label.includes('Итого') ? ` ${meter.unit}` : '');
                }
                return label;
              }
            }
          }
        },
        scales: {
          yConsumption: {
            type: 'linear',
            position: 'left',
            title: { display: true, text: `Потребление (${meter.unit})` },
            beginAtZero: true
          },
          yCost: {
            type: 'linear',
            position: 'right',
            title: { display: true, text: 'Стоимость (₽)' },
            grid: { drawOnChartArea: false },
            beginAtZero: true
          }
        }
      }
    });
  } else {
    // Для не-электрики: линейный - потребление, столбчатая - стоимость
    const consumptionData = sortedRows.map(r => r.totalQty || 0);
    const costData = sortedRows.map(r => r.totalCost || 0);

    mainChart = safeChart(canvas, {
      data: {
        labels,
        datasets: [
          {
            type: 'line',
            label: `Потребление (${meter.unit})`,
            data: consumptionData,
            borderColor: 'rgba(54, 162, 235, 1)',
            backgroundColor: 'rgba(54, 162, 235, 0.1)',
            borderWidth: 3,
            tension: 0.4,
            yAxisID: 'yConsumption'
          },
          {
            type: 'bar',
            label: 'Стоимость (₽)',
            data: costData,
            backgroundColor: 'rgba(75, 192, 192, 0.7)',
            borderColor: 'rgba(75, 192, 192, 1)',
            borderWidth: 1,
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
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: function(context) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.dataset.label.includes('₽')) {
                  label += fmt.money(context.parsed.y);
                } else {
                  label += fmt.num(context.parsed.y) + ` ${meter.unit}`;
                }
                return label;
              }
            }
          }
        },
        scales: {
          yConsumption: {
            type: 'linear',
            position: 'left',
            title: { display: true, text: `Потребление (${meter.unit})` },
            beginAtZero: true
          },
          yCost: {
            type: 'linear',
            position: 'right',
            title: { display: true, text: 'Стоимость (₽)' },
            grid: { drawOnChartArea: false },
            beginAtZero: true
          }
        }
      }
    });
  }
}