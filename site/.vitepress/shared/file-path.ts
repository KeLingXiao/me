// Display helpers shared by build-time indexes and browser components.
export function toPosixPath(path: string) {
  return path.replace(/\\/g, '/');
}

export function fileName(path: string) {
  return toPosixPath(path).split('/').pop() || '';
}
