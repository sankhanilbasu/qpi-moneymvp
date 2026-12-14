// SSL domain-control validation files, served from the worker because the
// static host does not serve dot-folders such as /.well-known/ from public/.
// Remove an entry once its certificate has been issued.
const PKI_VALIDATION_PREFIX = "/.well-known/pki-validation/";

const PKI_VALIDATION_FILES: Record<string, string> = {
  "01a26f63-a273-7d82-b3ef-9b409749c3d1.txt": "j5Ja7Hv4XHu4foRVQVMwE0p0smY",
};

export function pkiValidationResponse(request: Request): Response | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;

  const { pathname } = new URL(request.url);
  if (!pathname.startsWith(PKI_VALIDATION_PREFIX)) return null;

  const body = PKI_VALIDATION_FILES[pathname.slice(PKI_VALIDATION_PREFIX.length)];
  if (body === undefined) return null;

  return new Response(request.method === "HEAD" ? null : body, {
    status: 200,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
