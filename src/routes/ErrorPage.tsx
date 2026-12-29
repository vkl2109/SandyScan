import { Link } from "react-router";
export function ErrorPage() {
  return (
    <main className="stack notFound">
      <h1>404</h1>
      <h2>You have found a secret place.</h2>
      <p>
        Unfortunately, this is only a 404 page. You may have mistyped the
        address, or the page has been moved to another URL.
      </p>
      <Link to="/">Take me back to home page</Link>
    </main>
  );
}
