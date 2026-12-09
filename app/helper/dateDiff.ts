export default function dateDiff(a: Maybe<string>, b: Maybe<string>) {
  if (!a || !b) {
    return Infinity;
  }
  return Math.abs(new Date(a).getTime() - new Date(b).getTime());
}
