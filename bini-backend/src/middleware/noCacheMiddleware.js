/**
 * noCache middleware
 * 
 * ✅ FIX: Prevents browser from caching API responses.
 * 
 * Root cause of "Loading requests..." stuck forever:
 * The browser cached early API responses (empty/errored) and returned
 * 304 Not Modified on subsequent calls. Angular's HttpClient received
 * a 304 with no body, so response.data was undefined and loading
 * never resolved.
 * 
 * Apply this to your Express app BEFORE your routes:
 *   const noCache = require('./middleware/noCacheMiddleware');
 *   app.use('/api', noCache);
 */
module.exports = function noCache(req, res, next) {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma':        'no-cache',
    'Expires':       '0'
  });
  next();
};