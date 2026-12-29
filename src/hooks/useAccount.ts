import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { auth } from "../auth";

export function useAccount() {
  const cache = useQueryClient();
  const [account, setAccount] = useState({ uid: "", name: "", image: "" });
  useEffect(() => {
    let previous = "";
    const {
      data: { subscription },
    } = auth.onAuthStateChange((_, session) => {
      const user = session?.user;
      const uid = user?.id ?? "";
      if (previous !== uid) cache.clear();
      previous = uid;
      setAccount({
        uid,
        name: user?.user_metadata.full_name || "",
        image: user?.user_metadata.avatar_url || "",
      });
    });
    return () => subscription.unsubscribe();
  }, [cache]);
  return account;
}
