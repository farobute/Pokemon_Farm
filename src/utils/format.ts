/** 将毫秒格式化为简洁秒数（如 2500 -> "2.5s"） */
export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}
