import { useEffect } from "react";
import { getReadProvider } from "../services/contract";

/** Calls `callback` whenever a new block is mined, so views update without a page reload. */
export function useChainRefresh(callback) {
  useEffect(() => {
    const provider = getReadProvider();
    let timer;
    const onBlock = () => {
      clearTimeout(timer);
      timer = setTimeout(callback, 300);
    };
    provider.on("block", onBlock);
    return () => {
      clearTimeout(timer);
      provider.off("block", onBlock);
    };
  }, [callback]);
}
