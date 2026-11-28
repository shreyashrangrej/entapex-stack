"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePasswordAuth } from "@/lib/session";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const auth = usePasswordAuth();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const signUp = mode === "sign-up";
  const byEmail = auth.identifier === "email";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const identifier = String(form.get("identifier")).trim();
    const password = String(form.get("password"));

    setPending(true);
    setError(null);
    const problem = signUp
      ? await auth.signUp({ identifier, password, name: String(form.get("name") ?? "") })
      : await auth.signIn({ identifier, password });
    setPending(false);

    if (problem) {
      setError(problem);
      return;
    }
    router.push("/todos");
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{signUp ? "Create an account" : "Sign in"}</CardTitle>
        <CardDescription>
          {signUp && byEmail ? "Use any email; nothing is sent to it." : "Welcome back."}
        </CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit}>
        <CardContent className="flex flex-col gap-4">
          {signUp && byEmail && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" autoComplete="name" required />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="identifier">{byEmail ? "Email" : "Username"}</Label>
            <Input
              id="identifier"
              name="identifier"
              type={byEmail ? "email" : "text"}
              autoComplete={byEmail ? "email" : "username"}
              required
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              minLength={8}
              autoComplete={signUp ? "new-password" : "current-password"}
              required
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </CardContent>
        <CardFooter className="mt-4 flex flex-col items-stretch gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? "Please wait…" : signUp ? "Create account" : "Sign in"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {signUp ? "Already have an account? " : "New here? "}
            <Link href={signUp ? "/sign-in" : "/sign-up"} className="underline underline-offset-4">
              {signUp ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
