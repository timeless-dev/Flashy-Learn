/** Structured data: describes the page to search engines and AI. */
export function JsonLd({ graph }: { graph: object[] }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") }} />
  );
}
