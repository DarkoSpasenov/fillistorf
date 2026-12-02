/** Liens d'itinéraire construits à partir de l'adresse postale (aucune géolocalisation demandée). */
export function directions(s: { street: string; zip: string; city: string }) {
  const q = encodeURIComponent(`${s.street}, ${s.zip} ${s.city}, Suisse`);
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${q}`,
    apple: `https://maps.apple.com/?daddr=${q}`,
  };
}
