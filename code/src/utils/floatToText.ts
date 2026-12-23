/**
 * 将小数转换为百分比字符串
 * @param value 待转换的小数
 * @param decimals 保留的小数位数
 * @param keepTrailingZeros 是否保留末尾多余的 0
 */
export function floatToPercentString(
    value: number,
    decimals: number = 1,
    keepTrailingZeros: boolean = true
): string {
    if (Number.isNaN(value) || !Number.isFinite(value)) {
        throw new Error(`${value} is not a finite number`);
    }

    const scale = Math.pow(10, decimals);
    const rounded = Math.round((value * 100 + Number.EPSILON) * scale) / scale;
    let result = rounded.toFixed(decimals);

    if (!keepTrailingZeros) {
        // 去除末尾多余的 0 和小数点
        result = result.replace(/(?:\.0+|(\.\d+?)0+)$/, "$1");
    }

    return `${result}%`;
}