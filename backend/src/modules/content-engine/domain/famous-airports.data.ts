/**
 * Airports of cities Saudi travellers know, for «كم كيلو بينهم؟».
 *
 * Source: OurAirports, https://ourairports.com/data/ («All data is released to
 * the Public Domain, and comes with no guarantee of accuracy or fitness for
 * use»), airports.csv read 2026-12-28. Codes, positions and English names are
 * the file's; the Arabic city names and levels are ours.
 *
 * `home`: a distance starts from one of these. No airport or city of a
 * country the owner excluded is listed.
 */
export interface FamousAirport {
  code: string;
  city: string;
  level: 'home' | 'easy' | 'medium';
  country: string;
  lat: number;
  lon: number;
  name: string;
}

export const OUR_AIRPORTS_SOURCE = {
  name: 'OurAirports',
  url: 'https://ourairports.com/data/',
  readAt: '2026-12-28',
} as const;

// prettier-ignore
export const FAMOUS_AIRPORTS: readonly FamousAirport[] = [
  { code: 'RUH', city: 'الرياض', level: 'home', country: 'SA', lat: 24.9576, lon: 46.6988, name: 'King Khalid International Airport' },
  { code: 'JED', city: 'جدة', level: 'home', country: 'SA', lat: 21.6802, lon: 39.1574, name: 'King Abdulaziz International Airport' },
  { code: 'DMM', city: 'الدمام', level: 'home', country: 'SA', lat: 26.4691, lon: 49.7982, name: 'King Fahd International Airport' },
  { code: 'MED', city: 'المدينة', level: 'home', country: 'SA', lat: 24.5534, lon: 39.7051, name: 'Prince Mohammad Bin Abdulaziz Airport' },
  { code: 'AHB', city: 'أبها', level: 'home', country: 'SA', lat: 18.2404, lon: 42.6566, name: 'Abha International Airport' },
  { code: 'TUU', city: 'تبوك', level: 'home', country: 'SA', lat: 28.3711, lon: 36.6249, name: 'Prince Sultan bin Abdulaziz International Airport' },
  { code: 'DXB', city: 'دبي', level: 'easy', country: 'AE', lat: 25.2498, lon: 55.371, name: 'Dubai International Airport' },
  { code: 'AUH', city: 'أبوظبي', level: 'easy', country: 'AE', lat: 24.441, lon: 54.6492, name: 'Zayed International Airport' },
  { code: 'DOH', city: 'الدوحة', level: 'easy', country: 'QA', lat: 25.2731, lon: 51.6081, name: 'Hamad International Airport' },
  { code: 'KWI', city: 'الكويت', level: 'easy', country: 'KW', lat: 29.2245, lon: 47.9698, name: 'Kuwait International Airport' },
  { code: 'BAH', city: 'المنامة', level: 'easy', country: 'BH', lat: 26.2673, lon: 50.6376, name: 'Bahrain International Airport' },
  { code: 'MCT', city: 'مسقط', level: 'easy', country: 'OM', lat: 23.6002, lon: 58.2853, name: 'Muscat International Airport' },
  { code: 'AMM', city: 'عمّان', level: 'easy', country: 'JO', lat: 31.7226, lon: 35.9932, name: 'Queen Alia International Airport' },
  { code: 'BEY', city: 'بيروت', level: 'easy', country: 'LB', lat: 33.8198, lon: 35.4874, name: 'Beirut Rafic Hariri International Airport' },
  { code: 'CAI', city: 'القاهرة', level: 'easy', country: 'EG', lat: 30.1115, lon: 31.3967, name: 'Cairo International Airport' },
  { code: 'IST', city: 'إسطنبول', level: 'easy', country: 'TR', lat: 41.2749, lon: 28.7321, name: 'İstanbul Airport' },
  { code: 'LHR', city: 'لندن', level: 'easy', country: 'GB', lat: 51.4707, lon: -0.4599, name: 'London Heathrow Airport' },
  { code: 'CDG', city: 'باريس', level: 'easy', country: 'FR', lat: 49.009, lon: 2.5541, name: 'Charles de Gaulle International Airport' },
  { code: 'JFK', city: 'نيويورك', level: 'easy', country: 'US', lat: 40.6394, lon: -73.7793, name: 'John F. Kennedy International Airport' },
  { code: 'HND', city: 'طوكيو', level: 'easy', country: 'JP', lat: 35.5497, lon: 139.787, name: 'Tokyo Haneda International Airport' },
  { code: 'SSH', city: 'شرم الشيخ', level: 'medium', country: 'EG', lat: 27.9773, lon: 34.3947, name: 'Sharm El Sheikh International Airport' },
  { code: 'CMN', city: 'الدار البيضاء', level: 'medium', country: 'MA', lat: 33.3675, lon: -7.59, name: 'Mohammed V International Airport' },
  { code: 'TUN', city: 'تونس', level: 'medium', country: 'TN', lat: 36.851, lon: 10.2272, name: 'Tunis Carthage International Airport' },
  { code: 'TZX', city: 'طرابزون', level: 'medium', country: 'TR', lat: 40.9951, lon: 39.7897, name: 'Trabzon International Airport' },
  { code: 'FCO', city: 'روما', level: 'medium', country: 'IT', lat: 41.8045, lon: 12.252, name: 'Rome–Fiumicino Leonardo da Vinci International Airport' },
  { code: 'MXP', city: 'ميلان', level: 'medium', country: 'IT', lat: 45.6306, lon: 8.7281, name: 'Milan Malpensa International Airport' },
  { code: 'BCN', city: 'برشلونة', level: 'medium', country: 'ES', lat: 41.2971, lon: 2.0785, name: 'Josep Tarradellas Barcelona-El Prat Airport' },
  { code: 'MAD', city: 'مدريد', level: 'medium', country: 'ES', lat: 40.4934, lon: -3.5722, name: 'Adolfo Suárez Madrid–Barajas Airport' },
  { code: 'ATH', city: 'أثينا', level: 'medium', country: 'GR', lat: 37.9364, lon: 23.9445, name: 'Athens Eleftherios Venizelos International Airport' },
  { code: 'VIE', city: 'فيينا', level: 'medium', country: 'AT', lat: 48.1103, lon: 16.5697, name: 'Vienna International Airport' },
  { code: 'MUC', city: 'ميونخ', level: 'medium', country: 'DE', lat: 48.3538, lon: 11.7861, name: 'Munich Airport' },
  { code: 'GVA', city: 'جنيف', level: 'medium', country: 'CH', lat: 46.2381, lon: 6.109, name: 'Geneva International Airport' },
  { code: 'AMS', city: 'أمستردام', level: 'medium', country: 'NL', lat: 52.3086, lon: 4.7639, name: 'Amsterdam Airport Schiphol' },
  { code: 'LAX', city: 'لوس أنجلوس', level: 'medium', country: 'US', lat: 33.9425, lon: -118.408, name: 'Los Angeles International Airport' },
  { code: 'MIA', city: 'ميامي', level: 'medium', country: 'US', lat: 25.796, lon: -80.2898, name: 'Miami International Airport' },
  { code: 'MCO', city: 'أورلاندو', level: 'medium', country: 'US', lat: 28.4294, lon: -81.309, name: 'Orlando International Airport' },
  { code: 'ICN', city: 'سيول', level: 'medium', country: 'KR', lat: 37.4691, lon: 126.451, name: 'Incheon International Airport' },
  { code: 'PEK', city: 'بكين', level: 'medium', country: 'CN', lat: 40.0773, lon: 116.5967, name: 'Beijing Capital International Airport' },
  { code: 'HKG', city: 'هونج كونج', level: 'medium', country: 'HK', lat: 22.3118, lon: 113.9149, name: 'Hong Kong International Airport' },
  { code: 'BKK', city: 'بانكوك', level: 'medium', country: 'TH', lat: 13.6811, lon: 100.747, name: 'Suvarnabhumi Airport' },
  { code: 'HKT', city: 'بوكيت', level: 'medium', country: 'TH', lat: 8.1133, lon: 98.3174, name: 'Phuket International Airport' },
  { code: 'SIN', city: 'سنغافورة', level: 'medium', country: 'SG', lat: 1.3502, lon: 103.994, name: 'Singapore Changi Airport' },
  { code: 'KUL', city: 'كوالالمبور', level: 'medium', country: 'MY', lat: 2.7456, lon: 101.71, name: 'Kuala Lumpur International Airport' },
  { code: 'CGK', city: 'جاكرتا', level: 'medium', country: 'ID', lat: -6.1256, lon: 106.656, name: 'Soekarno-Hatta International Airport' },
  { code: 'DPS', city: 'بالي', level: 'medium', country: 'ID', lat: -8.7484, lon: 115.1671, name: 'Denpasar I Gusti Ngurah Rai International Airport' },
  { code: 'DEL', city: 'دلهي', level: 'medium', country: 'IN', lat: 28.5556, lon: 77.0952, name: 'Indira Gandhi International Airport' },
  { code: 'BOM', city: 'مومباي', level: 'medium', country: 'IN', lat: 19.0887, lon: 72.8679, name: 'Chhatrapati Shivaji Maharaj International Airport' },
  { code: 'KHI', city: 'كراتشي', level: 'medium', country: 'PK', lat: 24.9065, lon: 67.1608, name: 'Jinnah International Airport' },
  { code: 'MNL', city: 'مانيلا', level: 'medium', country: 'PH', lat: 14.5086, lon: 121.02, name: 'Ninoy Aquino International Airport' },
  { code: 'MLE', city: 'المالديف', level: 'medium', country: 'MV', lat: 4.1918, lon: 73.5291, name: 'Velana International Airport' },
  { code: 'SYD', city: 'سيدني', level: 'medium', country: 'AU', lat: -33.9461, lon: 151.177, name: 'Sydney Kingsford Smith International Airport' },
  { code: 'TBS', city: 'تبليسي', level: 'medium', country: 'GE', lat: 41.6692, lon: 44.9547, name: 'Tbilisi International Airport' },
  { code: 'GYD', city: 'باكو', level: 'medium', country: 'AZ', lat: 40.4728, lon: 50.0509, name: 'Heydar Aliyev International Airport' },
  { code: 'SJJ', city: 'سراييفو', level: 'medium', country: 'BA', lat: 43.8246, lon: 18.3315, name: 'Sarajevo International Airport' },
  { code: 'SVO', city: 'موسكو', level: 'medium', country: 'RU', lat: 55.9775, lon: 37.3867, name: 'Sheremetyevo International Airport' },
  { code: 'CPT', city: 'كيب تاون', level: 'medium', country: 'ZA', lat: -33.974, lon: 18.6043, name: 'Cape Town International Airport' },
  { code: 'NBO', city: 'نيروبي', level: 'medium', country: 'KE', lat: -1.3189, lon: 36.9282, name: 'Jomo Kenyatta International Airport' },
  { code: 'ZNZ', city: 'زنجبار', level: 'medium', country: 'TZ', lat: -6.222, lon: 39.2249, name: 'Abeid Amani Karume International Airport' },
  { code: 'GRU', city: 'ساو باولو', level: 'medium', country: 'BR', lat: -23.4313, lon: -46.47, name: 'São Paulo/Guarulhos–Governor André Franco Montoro International Airport' },
];
