import { useState, useEffect, useRef } from "react";
import { IconUserCircle } from "@tabler/icons-react";
import { auth, signIn } from "../auth";
import { Dialog } from "../components/Dialog";
import { GoogleIcon } from "../components/utility/GoogleIcon";
import styles from "./RootHeader.module.css";

export function RootHeader({
  account,
}: {
  account: { uid: string; name: string; image: string };
}) {
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(undefined);
  useEffect(() => {
    let previous = window.scrollY;
    function scroll() {
      setHidden(window.scrollY > 100 && window.scrollY > previous);
      previous = window.scrollY;
    }
    function outside(e: PointerEvent) {
      if (menu.current && !menu.current.contains(e.target as Node))
        setOpen(false);
    }
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("pointerdown", outside);
      clearTimeout(timer.current);
    };
  }, []);
  async function authenticate() {
    setFailed(false);
    try {
      if (account.uid) {
        const { error } = await auth.signOut({ scope: "local" });
        if (error) throw error;
      } else await signIn();
      setOpen(false);
    } catch {
      setFailed(true);
    }
  }
  const error = failed && <span role="alert">Please Try Again</span>;
  const avatar = account.image ? (
    <img src={account.image} alt="" />
  ) : (
    <IconUserCircle size={40} stroke={1.4} />
  );
  return (
    <header className={styles.header} data-hidden={hidden}>
      <div className="row">
        <img width="50" height="50" src="/vite.svg" alt="" />
        <h1>Sandy Scan</h1>
      </div>
      {account.uid ? (
        <div
          ref={menu}
          className={styles.account}
          onMouseEnter={() => {
            clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setOpen(true), 200);
          }}
          onMouseLeave={() => {
            clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setOpen(false), 400);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
          }}
        >
          <button
            className={styles.avatar}
            aria-label="Account"
            aria-expanded={open}
            onClick={() => {
              clearTimeout(timer.current);
              setOpen(true);
            }}
          >
            {avatar}
          </button>
          {open && (
            <div className={"stack " + styles.menu}>
              <div className={styles.avatar}>{avatar}</div>
              {account.name}
              <hr />
              {error}
              <button className="btn xl" onClick={authenticate}>
                Sign Out
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <button className="btn xl" onClick={() => setOpen(true)}>
            Sign In
          </button>
          {open && (
            <Dialog label="Sign in" close={() => setOpen(false)}>
              <button className="btn xl" onClick={authenticate}>
                <GoogleIcon size={40} />
                Sign In
              </button>
              <strong>Save your codes!</strong>
              {error}
            </Dialog>
          )}
        </>
      )}
    </header>
  );
}
