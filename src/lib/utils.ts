import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatBytes(bytes: number | bigint | string, decimals = 2) {
  const b = typeof bytes === 'string' ? BigInt(bytes) : BigInt(bytes)
  if (b === BigInt(0)) return '0 Bytes'

  const k = BigInt(1024)
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']

  const i = Math.floor(Math.log(Number(b)) / Math.log(Number(k)))

  return `${parseFloat((Number(b) / Math.pow(Number(k), i)).toFixed(dm))} ${sizes[i]}`
}
