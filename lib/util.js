// Never let a button hang forever: reject after 25 seconds
export const withTimeout = (p, ms = 25000) =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("The network is slow. Check your internet and try again.")), ms))]);
export async function sha256(file) {
  const h = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
export const okFile = (f) => !!f && /\.(jpe?g|png|pdf)$/i.test(f.name) && /^(image\/(jpeg|png)|application\/pdf)$/.test(f.type) && f.size <= 5 * 1024 * 1024;
export const DISPOSABLE = ["mailinator", "tempmail", "10minutemail", "guerrillamail", "yopmail", "trashmail", "throwaway", "sharklasers"];
