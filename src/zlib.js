// Browservervanger voor node:zlib, alleen wat just-bash gebruikt (gzip, tar -z).
import { gzipSync as gz, gunzipSync as gu } from 'fflate'
export const constants = { Z_BEST_COMPRESSION:9, Z_BEST_SPEED:1, Z_DEFAULT_COMPRESSION:-1 }
export const gzipSync = (b, o) => gz(b, { level:Math.max(1, Math.min(9, o?.level > 0 ? o.level : 6)) })
export const gunzipSync = b => gu(b)
export default { constants, gzipSync, gunzipSync }
