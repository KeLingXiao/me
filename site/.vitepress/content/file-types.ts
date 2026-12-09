export const sourceExtensions = [
  '.ts',
  '.tsx',
  '.mts',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.vue',
  '.css',
];
export const assetPattern =
  /\.(?:md|markdown|png|jpe?g|gif|svg|webp|avif|ico|pdf|mp4|webm|mp3|wav)$/i;
export function isContentFile(file: string) {
  return (
    assetPattern.test(file) ||
    sourceExtensions.some((extension) => file.endsWith(extension)) ||
    /\.(?:py|html)$/i.test(file)
  );
}
