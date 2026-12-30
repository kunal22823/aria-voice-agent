// Turns spoken numbers (English, Hinglish, Hindi) into a digit string. Unknown word => ''.
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/\u093c/g, '').replace(/\u0901/g, '\u0902');
const words = new Map();
const add = (list, start = 0) => list.split(' ').forEach((w, i) =>
  w.split('|').forEach(v => words.set(norm(v), String(start + i))));

add('zero|oh|shunya|sifar one|ek two|do three|teen four|char|chaar five|paanch|panch six|chhe|chhah|che seven|saat|sat eight|aath|ath nine|nau');
add('शून्य|ज़ीरो एक दो तीन चार पांच छह|छः|छे सात आठ नौ');
add('दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस', 10);
add('बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस', 20);
add('तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस', 30);
add('चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास', 40);
add('पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ', 50);
add('साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर', 60);
add('सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी|उनासी', 70);
add('अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी', 80);
add('नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे', 90);

export function toDigits(input) {
  const text = norm(input).replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966);
  let out = '', repeat = 1;
  for (const t of text.split(/[\s,.\-]+/).filter(Boolean)) {
    if (t === 'double') repeat = 2;
    else if (t === 'triple') repeat = 3;
    else {
      const d = /^\d+$/.test(t) ? t : words.get(t);
      if (d === undefined) return '';
      out += d.repeat(repeat); repeat = 1;
    }
  }
  return out;
}
