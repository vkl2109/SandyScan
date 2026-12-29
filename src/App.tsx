import { createBrowserRouter, RouterProvider } from "react-router";
import { RootLayout } from "./layout/RootLayout";
import { LandingPage } from "./routes/LandingPage";
import { ErrorPage } from "./routes/ErrorPage";

const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    errorElement: (
      <main role="alert">
        This page couldn’t load.{" "}
        <button onClick={() => location.reload()}>Retry</button>
      </main>
    ),
    children: [{ index: true, Component: LandingPage }],
  },
  { path: "*", Component: ErrorPage },
]);
export function App() {
  return <RouterProvider router={router} />;
}
