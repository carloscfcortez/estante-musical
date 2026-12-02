/**
 * Reads a local file (e.g. a `file://` URI from expo-document-picker) into a Blob.
 *
 * Expo replaces the global `fetch` with `expo/fetch`, whose multipart encoder does not
 * accept React Native's `{ uri, name, type }` FormData parts ("Unsupported FormDataPart
 * implementation"). It does accept a real Blob, so we load the file through React Native's
 * XMLHttpRequest (which still understands local URIs) and append that Blob instead.
 */
export function readFileAsBlob(uri: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => resolve(xhr.response as Blob);
    xhr.onerror = () => reject(new Error(`Could not read file: ${uri}`));
    xhr.responseType = "blob";
    xhr.open("GET", uri);
    xhr.send();
  });
}
