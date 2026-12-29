// Shared by the browser and the server, so both apply the same rules.
export const WILAYAS = ("Adrar|Chlef|Laghouat|Oum El Bouaghi|Batna|Béjaïa|Biskra|Béchar|Blida|Bouira|Tamanrasset|Tébessa|Tlemcen|Tiaret|Tizi Ouzou|Alger|Djelfa|Jijel|Sétif|Saïda|Skikda|Sidi Bel Abbès|Annaba|Guelma|Constantine|Médéa|Mostaganem|M'Sila|Mascara|Ouargla|Oran|El Bayadh|Illizi|Bordj Bou Arréridj|Boumerdès|El Tarf|Tindouf|Tissemsilt|El Oued|Khenchela|Souk Ahras|Tipaza|Mila|Aïn Defla|Naâma|Aïn Témouchent|Ghardaïa|Relizane|Timimoun|Bordj Badji Mokhtar|Ouled Djellal|Béni Abbès|In Salah|In Guezzam|Touggourt|Djanet|El M'Ghair|El Meniaa|Aflou|El Abiodh Sidi Cheikh|El Aricha|El Kantara|Barika|Bou Saâda|Bir El Ater|Ksar El Boukhari|Ksar Chellala|Aïn Oussara|Messaad").split('|');

// Accepts 05/06/07 mobiles, with or without +213. Returns 0XXXXXXXXX, or null.
export function normalizePhone(value) {
  const latin = String(value).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632);
  const m = latin.replace(/[\s.\-()]/g, '').match(/^(?:\+213|00213|0)([567]\d{8})$/);
  return m ? '0' + m[1] : null;
}

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);

export function validateOrder(input) {
  const data = {
    fullName: clean(input.fullName, 80),
    phone: normalizePhone(input.phone ?? ''),
    email: clean(input.email, 120),
    wilaya: clean(input.wilaya, 40),
    commune: clean(input.commune, 60),
    address: clean(input.address, 250)
  };
  const errors = {};
  if (data.fullName.length < 3) errors.fullName = 'Enter your full name.';
  if (!data.phone) errors.phone = 'Enter a mobile number like 0551 23 45 67 or +213 551 23 45 67.';
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errors.email = 'Check the email address, or leave it empty.';
  if (!WILAYAS.includes(data.wilaya)) errors.wilaya = 'Choose your wilaya.';
  if (data.commune.length < 2) errors.commune = 'Enter your commune or city.';
  if (data.address.length < 8) errors.address = 'Enter the full address: street, building, landmark.';
  return { data, errors, ok: Object.keys(errors).length === 0 };
}
