/**
 * 取左闭右开区间 [min, max) 内的随机整数
 * @param min 最小值（包含）
 * @param max 最大值（不包含）
 */
export function getRandomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min)) + min;
}

/**
 * 取左闭右开区间 [min, max) 内的随机浮点数
 * @param min 最小值（包含）
 * @param max 最大值（不包含）
 */
export function getRandomFloat(min: number, max: number): number {
    return Math.random() * (max - min) + min;
}