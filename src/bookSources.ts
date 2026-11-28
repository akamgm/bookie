export const GOOGLE_BOOKS_PREFIX = "google-books:";

export function googleBooksUrl(id: string) {
  if (!id.startsWith(GOOGLE_BOOKS_PREFIX)) return undefined;
  return `https://books.google.com/books?id=${encodeURIComponent(id.slice(GOOGLE_BOOKS_PREFIX.length))}`;
}
