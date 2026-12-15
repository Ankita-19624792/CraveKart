const calculateDynamicResalePrice = (listing, nearbyDemand = 0.5) => {
  const now = Date.now();
  const listedMs = new Date(listing.listedAt).getTime();
  const expiresMs = new Date(listing.expiresAt).getTime();

  const totalWindow = Math.max(1, expiresMs - listedMs);
  const elapsed = Math.max(0, now - listedMs);

  const T = Math.min(1, elapsed / totalWindow);
  const F = Math.min(1, Math.max(0, listing.perishabilityScore ?? 0.5));
  const N = Math.min(1, Math.max(0, nearbyDemand));

  const dMin = listing.dMin ?? 0.15;
  const dMax = listing.dMax ?? 0.6;

  const urgencyScore = 0.5 * T + 0.3 * F + 0.2 * (1 - N);
  const discountRate = dMin + (dMax - dMin) * urgencyScore;
  const resalePrice = Math.max(1, Math.round(listing.basePrice * (1 - discountRate)));

  return {
    basePrice: listing.basePrice,
    resalePrice,
    discountPercent: Math.round(discountRate * 100),
    timeElapsedFraction: Number(T.toFixed(2)),
    secondsRemaining: Math.max(0, Math.floor((expiresMs - now) / 1000)),
  };
};

module.exports = { calculateDynamicResalePrice };
