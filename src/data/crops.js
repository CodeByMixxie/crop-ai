export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

// Approximate, general guide values (North India style). They vary by region and variety.
// days = [min, max] from sowing/planting to first harvest.
export const crops = [
  { id: 'rice', name: 'Rice', type: 'Kharif', sow: [6, 7], harvest: [10, 11], days: [110, 150], water: 'High', temp: '20–35°C', soil: 'Clay or clay loam that holds water' },
  { id: 'maize', name: 'Maize', type: 'Kharif', sow: [6, 7], harvest: [9, 10], days: [90, 120], water: 'Medium', temp: '21–30°C', soil: 'Well-drained loam' },
  { id: 'chickpea', name: 'Chickpea', type: 'Rabi', sow: [10, 11], harvest: [2, 3], days: [95, 120], water: 'Low', temp: '15–30°C', soil: 'Well-drained sandy loam or loam' },
  { id: 'kidneybeans', name: 'Kidney Beans', type: 'Rabi', sow: [10, 11], harvest: [2, 3], days: [90, 130], water: 'Medium', temp: '15–25°C', soil: 'Well-drained loam' },
  { id: 'pigeonpeas', name: 'Pigeon Peas', type: 'Kharif', sow: [6, 7], harvest: [11, 12, 1], days: [150, 250], water: 'Low', temp: '20–30°C', soil: 'Well-drained loam' },
  { id: 'mothbeans', name: 'Moth Beans', type: 'Kharif', sow: [7], harvest: [9, 10], days: [60, 90], water: 'Low', temp: '25–35°C', soil: 'Sandy or light soils' },
  { id: 'mungbean', name: 'Mung Bean', type: 'Kharif', sow: [6, 7], harvest: [9, 10], days: [60, 90], water: 'Low', temp: '25–35°C', soil: 'Loam or sandy loam' },
  { id: 'blackgram', name: 'Black Gram', type: 'Kharif', sow: [6, 7], harvest: [9, 10], days: [70, 90], water: 'Low', temp: '25–35°C', soil: 'Loam or clay loam' },
  { id: 'lentil', name: 'Lentil', type: 'Rabi', sow: [10, 11], harvest: [2, 3], days: [100, 140], water: 'Low', temp: '15–25°C', soil: 'Loam' },
  { id: 'pomegranate', name: 'Pomegranate', type: 'Perennial', sow: [7, 8], harvest: [9, 10, 11, 12, 1, 2], days: [730, 1095], water: 'Low', temp: '25–35°C', soil: 'Well-drained loam' },
  { id: 'banana', name: 'Banana', type: 'Perennial', sow: [2, 3, 7], harvest: ALL, days: [330, 420], water: 'High', temp: '20–35°C', soil: 'Rich, well-drained loam' },
  { id: 'mango', name: 'Mango', type: 'Perennial', sow: [7, 8], harvest: [4, 5, 6, 7], days: [1095, 1825], water: 'Low', temp: '24–30°C', soil: 'Deep, well-drained loam' },
  { id: 'grapes', name: 'Grapes', type: 'Perennial', sow: [1, 2], harvest: [2, 3, 4], days: [540, 730], water: 'Medium', temp: '15–35°C', soil: 'Well-drained sandy loam' },
  { id: 'watermelon', name: 'Watermelon', type: 'Zaid', sow: [2, 3], harvest: [5, 6], days: [80, 110], water: 'Medium', temp: '24–30°C', soil: 'Sandy loam' },
  { id: 'muskmelon', name: 'Muskmelon', type: 'Zaid', sow: [2, 3], harvest: [5, 6], days: [75, 100], water: 'Medium', temp: '25–32°C', soil: 'Sandy loam' },
  { id: 'apple', name: 'Apple', type: 'Perennial', sow: [12, 1, 2], harvest: [8, 9, 10], days: [1460, 2190], water: 'Medium', temp: '15–24°C', soil: 'Deep, well-drained loam (cool hills)' },
  { id: 'orange', name: 'Orange', type: 'Perennial', sow: [7, 8, 2], harvest: [11, 12, 1, 2], days: [1095, 1825], water: 'Medium', temp: '15–30°C', soil: 'Well-drained loam' },
  { id: 'papaya', name: 'Papaya', type: 'Perennial', sow: [2, 3, 9], harvest: ALL, days: [270, 360], water: 'Medium', temp: '25–32°C', soil: 'Well-drained loam, no waterlogging' },
  { id: 'coconut', name: 'Coconut', type: 'Perennial', sow: [6, 7, 8, 9], harvest: ALL, days: [1460, 2190], water: 'High', temp: '27–32°C', soil: 'Sandy loam or coastal alluvial' },
  { id: 'cotton', name: 'Cotton', type: 'Kharif', sow: [4, 5, 6], harvest: [10, 11, 12, 1], days: [150, 180], water: 'Medium', temp: '21–35°C', soil: 'Deep black or loam soil' },
  { id: 'jute', name: 'Jute', type: 'Kharif', sow: [3, 4, 5], harvest: [7, 8, 9], days: [100, 130], water: 'High', temp: '24–37°C', soil: 'Alluvial loam' },
  { id: 'coffee', name: 'Coffee', type: 'Perennial', sow: [6, 7], harvest: [11, 12, 1, 2], days: [1095, 1460], water: 'Medium', temp: '15–28°C', soil: 'Well-drained loam, partial shade' },
]

export function monthList(list) {
  if (list.length === 12) return 'Year-round'
  return list.map(m => MONTHS[m - 1]).join(', ')
}

export function fmtDays([a, b]) {
  if (a >= 500) return `${Math.round((a / 365) * 10) / 10}–${Math.round((b / 365) * 10) / 10} years`
  return `${a}–${b} days`
}