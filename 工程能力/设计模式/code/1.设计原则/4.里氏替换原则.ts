interface Readable {
  read: () => void;
}

interface Writable {
  write: () => void;
}

interface Storage extends Readable, Writable {}

interface ReadOnlyStorage extends Readable, Writable {}
