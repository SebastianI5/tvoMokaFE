export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000',
  /**
   * Left empty on purpose. A PrimeNG key is an account token: set
   * `window.__TVO_PRIMENG_LICENSE__` in `public/runtime-config.js` locally
   * (that file is the dev injector; do not commit a real key) or pass
   * `PRIMENG_LICENSE` to the server, which writes `/runtime-config.js`.
   */
  primeNgLicense: '',
};
