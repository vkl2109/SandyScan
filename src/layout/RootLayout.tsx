import { Fragment } from "react";
import { Outlet } from "react-router";
import { RootHeader } from "./RootHeader";
import { useAccount } from "../hooks/useAccount";
export function RootLayout() {
  const account = useAccount();
  return (
    <Fragment key={account.uid}>
      <RootHeader account={account} />
      <main>
        <Outlet context={account.uid} />
      </main>
    </Fragment>
  );
}
