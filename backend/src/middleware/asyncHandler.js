/** Capture les promesses rejetées des handlers async et les transmet à Express. */
export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}
