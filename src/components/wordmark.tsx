import { Link } from "@tanstack/react-router";

export function Wordmark() {
  return (
    <Link to="/" className="font-display text-2xl font-extrabold tracking-tight text-foreground">
      Linkhub<span className="text-primary">.</span>
    </Link>
  );
}
