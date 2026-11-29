"use client";

import { HandleSSOCallback } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

/** Where Google sends people back to. Clerk finishes the sign-in, then we go home. */
export default function SSOCallbackPage() {
  const router = useRouter();
  const home = () => router.replace("/");
  return (
    <HandleSSOCallback
      navigateToApp={({ decorateUrl }) => {
        const url = decorateUrl("/");
        if (url.startsWith("http")) window.location.href = url;
        else router.replace(url);
      }}
      navigateToSignIn={home}
      navigateToSignUp={home}
    />
  );
}
