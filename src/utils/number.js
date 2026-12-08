/**
 * 按「有效数字」格式化（区别于保留小数位）。
 * 例：sig(968, 3) → "968"；sig(1250, 3) → "1250"；sig(-94.96, 3) → "-95.0"；sig(0.89, 3) → "0.890"
 * toPrecision 对 1250 会给出 "1.25e+3"，这里统一转回普通十进制写法。
 */
export function sig(value, digits = 3) {
    if (value == null || value === '') return null
    const n = Number(value)
    if (!Number.isFinite(n)) return null
    if (n === 0) return '0'
    const p = n.toPrecision(digits)
    if (!p.includes('e')) return p
    const plain = Number(p)
    // 有效数字后仍是小数时保留（如 1.25e-2 → 0.0125），整数直接输出
    return Number.isInteger(plain) ? String(plain) : String(Number(plain.toPrecision(12)))
}

/** 固定小数位（水位 2 位、雨量 1 位用这个） */
export function fixed(value, digits) {
    if (value == null || value === '') return null
    const n = Number(value)
    return Number.isFinite(n) ? n.toFixed(digits) : null
}
