export const dynamic = "force-static";

const SECURITY_TXT = `Contact: mailto:industryguruinfo@gmail.com
Contact: tel:+91-98182-30418
Preferred-Languages: en, hi
Canonical: https://www.optimaconnect.in/.well-known/security.txt
Expires: 2027-11-06T00:00:00.000Z
`;

export async function GET() {
  return new Response(SECURITY_TXT, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}

