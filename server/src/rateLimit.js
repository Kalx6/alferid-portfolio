import * as rl from 'express-rate-limit'

export const rateLimit = rl.default ?? rl.rateLimit

// Visitors on IPv6 get a whole network of addresses, so group them. Older versions of the package lack this helper.
export const ipKeyGenerator = rl.ipKeyGenerator ?? ((ip) => ip)
