/**
 * Rubber-stamped category tag — the passbook signature.
 * Thin double-border, letterspaced uppercase mono, slightly rotated on hover.
 */
export default function StampTag({ name }: { name: string }) {
  return (
    <span className="stamp-tag text-brick" title={name}>
      {name}
    </span>
  );
}
