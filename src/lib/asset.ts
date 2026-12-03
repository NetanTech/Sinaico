export type AssetSource = string | { src: string };

export function assetSrc(asset: AssetSource): string {
  return typeof asset === "string" ? asset : asset.src;
}
