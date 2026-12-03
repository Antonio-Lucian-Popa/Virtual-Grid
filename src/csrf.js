// Token-ul CSRF al paginii (Django, Laravel, Rails), separat ca să-l poată folosi și modulele mici.

/**
 * Token-ul CSRF: din cookie-ul `csrftoken` (Django) sau din câmpul `csrfmiddlewaretoken` /
 * `<meta name="csrf-token">` (Laravel, Rails). '' dacă nu există.
 */
export function csrfToken(doc = document) {
  const fromCookie = doc.cookie.split(';').map(c => c.trim()).find(c => c.startsWith('csrftoken='));

  if (fromCookie) {
    return decodeURIComponent(fromCookie.slice('csrftoken='.length));
  }

  return doc.querySelector('[name=csrfmiddlewaretoken]')?.value
    ?? doc.querySelector('meta[name="csrf-token"]')?.content
    ?? '';
}
