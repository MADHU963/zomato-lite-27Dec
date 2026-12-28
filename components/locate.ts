/** Asks the browser for the customer's position. Returns why not when it isn't given. */
export function locate(): Promise<{ lat: number; lng: number } | string> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve('This browser can’t share your location. Search or choose a city instead.');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      (error) => resolve(error.code === error.PERMISSION_DENIED ? 'Location permission is off. That’s fine: search or choose a city instead.' : 'We couldn’t get your location. Search or choose a city instead.'),
      { timeout: 10_000, maximumAge: 300_000 },
    );
  });
}
